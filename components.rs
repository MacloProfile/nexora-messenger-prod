//! Standalone Nexora components. No account or network is needed for tests.
#[path = "crates/crypto/src/archive.rs"]
pub mod archive;
#[path = "apps/desktop/src/design.rs"]
pub mod design;
#[path = "apps/desktop/src/proxy.rs"]
pub mod proxy;

#[cfg(test)]
mod tests {
    use super::{design::Palette, proxy::Proxy};

    #[test]
    fn language_and_theme_are_independent() {
        let dark = Palette::new(false, false);
        assert_eq!(dark.tr("Привет", "Hello"), "Привет");
        let light = Palette::new(true, true);
        assert_eq!(light.tr("Привет", "Hello"), "Hello");
        assert_ne!(dark.bg, light.bg);
    }

    #[test]
    fn proxy_display_hides_address_and_credentials() {
        let mut proxy = Proxy::default();
        proxy.address = "192.0.2.42:1080".into();
        assert!(!proxy.label().contains("192.0.2.42"));
        proxy.username = "example".into();
        assert!(proxy.validate().is_err());
        assert!(!proxy.label().contains(&proxy.username));
    }
}
