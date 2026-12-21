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
    fn filtering_the_sidebar_preserves_message_ids() {
        let ctx = egui::Context::default();
        super::design::fonts(&ctx);
        let frame = |has_results| {
            let mut rows = Vec::new();
            let _ = ctx.run_ui(Default::default(), |ui| {
                rows.clear();
                let bounds = ui.max_rect();
                if has_results {
                    let _ = super::design::child(ui, bounds, "sidebar");
                }
                let mut history = super::design::child(ui, bounds, "history");
                for _ in 0..8 {
                    let (_, response) =
                        history.allocate_exact_size(egui::vec2(160., 48.), egui::Sense::hover());
                    rows.push(response.id);
                }
            });
            rows
        };
        let initial = frame(true);
        assert_eq!(initial.len(), 8);
        assert_eq!(frame(false), initial);
        assert_eq!(frame(true), initial);
    }

    #[test]
    fn local_help_opens_without_a_connection() {
        let ctx = egui::Context::default();
        let _ = ctx.run_ui(Default::default(), |ui| {
            super::design::open_help(ui, 0);
            super::design::context_help(ui);
            assert!(!ui.is_enabled());
        });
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
