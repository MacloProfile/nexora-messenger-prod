use anyhow::{Context, Result, ensure};
use chacha20poly1305::{
    XChaCha20Poly1305, XNonce,
    aead::{Aead, KeyInit, Payload},
};
use rand::{RngCore, rngs::OsRng};
use zeroize::Zeroizing;

pub type History = Vec<(String, Vec<u8>, String)>;
pub type HistoryKey = Zeroizing<[u8; 32]>;
const HEADER: &[u8] = b"messenger/history/v1";

pub fn seal_history(history: &History) -> Result<(HistoryKey, Vec<u8>)> {
    let mut key = HistoryKey::default();
    OsRng.fill_bytes(&mut *key);
    let mut nonce = [0u8; 24];
    OsRng.fill_bytes(&mut nonce);
    let plaintext = Zeroizing::new(serde_json::to_vec(history)?);
    let cipher = XChaCha20Poly1305::new((&*key).into());
    let ciphertext = cipher
        .encrypt(
            XNonce::from_slice(&nonce),
            Payload {
                msg: &plaintext,
                aad: HEADER,
            },
        )
        .ok()
        .context("backup failed")?;
    Ok((key, [HEADER, &nonce, &ciphertext].concat()))
}

pub fn read_history(key: &HistoryKey, archive: &[u8]) -> Result<History> {
    let data = archive
        .strip_prefix(HEADER)
        .context("invalid backup format")?;
    ensure!(data.len() >= 40, "short archive");
    let cipher = XChaCha20Poly1305::new((&**key).into());
    let plaintext = Zeroizing::new(
        cipher
            .decrypt(
                XNonce::from_slice(&data[..24]),
                Payload {
                    msg: &data[24..],
                    aad: HEADER,
                },
            )
            .ok()
            .context("invalid backup or key")?,
    );
    Ok(serde_json::from_slice(&plaintext)?)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn authenticated_archive_round_trip() -> Result<()> {
        let history = vec![("1".to_owned(), vec![1, 2, 3], "Привет!".to_owned())];
        let (key, mut bytes) = seal_history(&history)?;
        assert_eq!(read_history(&key, &bytes)?, history);
        assert!(read_history(&key, &bytes[..HEADER.len()]).is_err());
        let (other, _) = seal_history(&history)?;
        assert!(read_history(&other, &bytes).is_err());
        *bytes.last_mut().unwrap() ^= 1;
        assert!(read_history(&key, &bytes).is_err());
        Ok(())
    }
}
