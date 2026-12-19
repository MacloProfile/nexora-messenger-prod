use anyhow::{Context, Result, ensure};
use base64::{Engine, engine::general_purpose::STANDARD};
use serde::{Deserialize, Serialize};
use std::io::{Read, Write};
use std::net::{SocketAddr, TcpStream};
use std::time::Duration;
use zeroize::Zeroize;

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct Proxy {
    pub http: bool,
    pub address: String,
    pub username: String,
    pub password: String,
}

impl Drop for Proxy {
    fn drop(&mut self) {
        self.username.zeroize();
        self.password.zeroize();
    }
}

pub fn masked_ip(ip: std::net::IpAddr) -> String {
    match ip.to_canonical() {
        std::net::IpAddr::V4(v) => format!("{}.•••.•••.•••", v.octets()[0]),
        std::net::IpAddr::V6(v) => format!("{:x}:••••:…", v.segments()[0]),
    }
}

impl Proxy {
    pub fn masked(&self) -> String {
        self.validate()
            .map(|addr| masked_ip(addr.ip()))
            .unwrap_or_else(|_| "•••".into())
    }
    pub fn label(&self) -> String {
        format!(
            "{} · {}",
            if self.http { "HTTP" } else { "SOCKS5" },
            self.masked()
        )
    }
    pub fn validate(&self) -> Result<SocketAddr> {
        let target: SocketAddr = self
            .address
            .trim()
            .parse()
            .context("Укажите IP и порт, например 127.0.0.1:1080")?;
        ensure!(
            target.port() != 0 && !target.ip().is_unspecified(),
            "Проверьте адрес"
        );
        ensure!(
            self.username.is_empty() == self.password.is_empty()
                && self.username.len() < 256
                && self.password.len() < 256
                && !self.username.contains(':'),
            "Проверьте логин и пароль прокси"
        );
        Ok(target)
    }
    pub fn test(&self) -> Result<()> {
        self.tunnel("example.com", 443).map(drop)
    }
    pub fn tunnel(&self, host: &str, port: u16) -> Result<TcpStream> {
        let mut s = socket(self.validate()?)?;
        self.extend(&mut s, host, port)?;
        Ok(s)
    }
    pub fn extend(&self, s: &mut TcpStream, host: &str, port: u16) -> Result<()> {
        self.validate()?;
        ensure!(
            port > 0
                && !host.is_empty()
                && host.len() <= 253
                && host
                    .bytes()
                    .all(|b| b.is_ascii_alphanumeric() || b".:-".contains(&b)),
            "Некорректный адрес узла"
        );
        let auth = !self.username.is_empty();
        if self.http {
            let target = if host.contains(':') {
                format!("[{host}]:{port}")
            } else {
                format!("{host}:{port}")
            };
            let mut req =
                zeroize::Zeroizing::new(format!("CONNECT {target} HTTP/1.1\r\nHost: {target}\r\n"));
            if auth {
                let b = zeroize::Zeroizing::new(
                    STANDARD.encode(format!("{}:{}", self.username, self.password)),
                );
                req.push_str(&format!("Proxy-Authorization: Basic {}\r\n", b.as_str()));
            }
            req.push_str("\r\n");
            s.write_all(req.as_bytes())?;
            // Read exactly the headers. A buffered reader here can eat the peer handshake.
            let mut head = Vec::new();
            while !head.ends_with(b"\r\n\r\n") {
                ensure!(head.len() < 4096, "Слишком большой заголовок");
                let mut b = [0];
                s.read_exact(&mut b)?;
                head.push(b[0]);
            }
            let status = std::str::from_utf8(&head)?
                .lines()
                .next()
                .unwrap_or_default();
            ensure!(
                status.starts_with("HTTP/1.") && status.split_whitespace().nth(1) == Some("200"),
                "Нет туннеля"
            );
            return Ok(());
        }
        let method = if auth { 2 } else { 0 };
        s.write_all(&[5, 1, method])?;
        let mut reply = [0; 2];
        s.read_exact(&mut reply)?;
        ensure!(reply == [5, method], "Нет SOCKS5");
        if auth {
            let mut data = zeroize::Zeroizing::new(vec![1]);
            for v in [&self.username, &self.password] {
                data.push(v.len() as u8);
                data.extend_from_slice(v.as_bytes())
            }
            s.write_all(&data)?;
            s.read_exact(&mut reply)?;
            ensure!(reply == [1, 0], "Ошибка авторизации")
        }
        let mut request = vec![5, 1, 0, 3, host.len() as u8];
        request.extend_from_slice(host.as_bytes());
        request.extend_from_slice(&port.to_be_bytes());
        s.write_all(&request)?;
        let mut response = [0; 4];
        s.read_exact(&mut response)?;
        ensure!(response[..3] == [5, 0, 0], "Нет туннеля");
        let size = match response[3] {
            1 => 4,
            4 => 16,
            3 => {
                let mut b = [0];
                s.read_exact(&mut b)?;
                usize::from(b[0])
            }
            _ => anyhow::bail!("Неверный ответ"),
        };
        s.read_exact(&mut vec![0; size + 2])?;
        Ok(())
    }
}
pub fn socket(addr: SocketAddr) -> Result<TcpStream> {
    let s = TcpStream::connect_timeout(&addr, Duration::from_secs(8))?;
    s.set_read_timeout(Some(Duration::from_secs(15)))?;
    s.set_write_timeout(Some(Duration::from_secs(15)))?;
    Ok(s)
}
#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{BufRead, BufReader};
    use std::net::TcpListener;
    #[test]
    fn connects_only_to_selected_proxy() -> Result<()> {
        for http in [false, true] {
            let listener = TcpListener::bind("127.0.0.1:0")?;
            let proxy = Proxy {
                http,
                address: listener.local_addr()?.to_string(),
                username: String::new(),
                password: String::new(),
            };
            let server = std::thread::spawn(move || -> Result<()> {
                let (mut s, _) = listener.accept()?;
                s.set_read_timeout(Some(Duration::from_secs(3)))?;
                if http {
                    let mut line = String::new();
                    let mut reader = BufReader::new(&mut s);
                    reader.read_line(&mut line)?;
                    ensure!(line == "CONNECT example.com:443 HTTP/1.1\r\n");
                    for _ in 0..2 {
                        reader.read_line(&mut line)?;
                    }
                    s.write_all(b"HTTP/1.1 200 OK\r\n\r\n")?;
                } else {
                    let mut request = [0; 3];
                    s.read_exact(&mut request)?;
                    ensure!(request == [5, 1, 0]);
                    s.write_all(&[5, 0])?;
                    let mut domain = [0; 18];
                    s.read_exact(&mut domain)?;
                    ensure!(&domain == b"\x05\x01\x00\x03\x0bexample.com\x01\xbb");
                    s.write_all(&[5, 0, 0, 1, 127, 0, 0, 1, 0, 1])?;
                }
                Ok(())
            });
            proxy.test()?;
            server.join().unwrap()?;
            assert!(proxy.test().is_err());
        }
        Ok(())
    }
}
