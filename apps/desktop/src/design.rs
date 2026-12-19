use egui::*;
use std::hash::Hash;
use std::sync::Arc;

pub const MENU: &str = "\u{e700}";
pub const USER: &str = "\u{e77b}";
pub const PEOPLE: &str = "\u{e716}";
pub const LOCK: &str = "\u{e72e}";
pub const KEY: &str = "\u{e8d7}";
pub const BACK: &str = "\u{e72b}";
pub const CLOSE: &str = "\u{e711}";
pub const SEARCH: &str = "\u{e721}";
pub const EDIT: &str = "\u{e70f}";
pub const GEAR: &str = "\u{e713}";
pub const SAVE: &str = "\u{e8a4}";
pub const FOLDER: &str = "\u{e8b7}";

pub const ADD: &str = "\u{e710}";
pub const COPY: &str = "\u{e8c8}";
pub const ARCHIVE: &str = "\u{e896}";
pub const PIN: &str = "\u{e718}";
pub const MORE: &str = "\u{e712}";
pub const WEB: &str = "\u{e774}";
pub const SHIELD: &str = "\u{ea18}";
pub const SIGNOUT: &str = "\u{f3b1}";
pub const SEND: &str = "\u{e724}";
pub const CHECK: &str = "\u{e73e}";
pub const CHAT: &str = "\u{e8bd}";
pub const MOON: &str = "\u{e708}";
pub const CHANNEL: &str = "\u{e789}";
pub const EYE: &str = "\u{e7b3}";
pub const HIDE: &str = "\u{ed1a}";
pub const NEXT: &str = "\u{e76c}";
pub const BLOCK: &str = "\u{e733}";
pub const LANG: &str = "\u{f2b7}";
pub const LIST: &str = "\u{ea37}";

pub fn fonts(ctx: &Context) {
    let mut def = FontDefinitions::default();
    for (name, family, paths) in [
        (
            "system",
            FontFamily::Proportional,
            [
                "C:/Windows/Fonts/segoeui.ttf",
                "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
            ],
        ),
        (
            "strong",
            FontFamily::Name("strong".into()),
            [
                "C:/Windows/Fonts/seguisb.ttf",
                "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
            ],
        ),
        (
            "icons",
            FontFamily::Name("icons".into()),
            [
                "C:/Windows/Fonts/segmdl2.ttf",
                "C:/Windows/Fonts/SegoeIcons.ttf",
            ],
        ),
    ] {
        let mut fallback = def.families[&FontFamily::Proportional].clone();
        if let Some(data) = paths.iter().find_map(|p| std::fs::read(p).ok()) {
            def.font_data
                .insert(name.into(), Arc::new(FontData::from_owned(data)));
            fallback.insert(0, name.into());
        }
        def.families.insert(family, fallback);
    }
    ctx.set_fonts(def);
    ctx.options_mut(|o| o.zoom_with_keyboard = false);
}

pub fn rgb(n: u32) -> Color32 {
    Color32::from_rgb((n >> 16) as u8, (n >> 8) as u8, n as u8)
}
pub fn rect(x: f32, y: f32, w: f32, h: f32) -> Rect {
    Rect::from_min_size(pos2(x, y), vec2(w, h))
}
pub fn fill(ui: &Ui, r: Rect, radius: u8, c: Color32) {
    ui.painter().rect_filled(r, radius, c);
}
pub fn font(size: f32, bold: bool) -> FontId {
    if bold {
        FontId::new(size, FontFamily::Name("strong".into()))
    } else {
        FontId::proportional(size)
    }
}
pub fn icon(ui: &Ui, p: Pos2, i: &str, size: f32, c: Color32) {
    if matches!(i, FOLDER | SAVE | ARCHIVE) {
        let xy = |x, y| p + vec2(x, y) * (size / 24.);
        let stroke = Stroke::new(1.7f32, c);
        let points = match i {
            SAVE => vec![
                xy(-8., -10.),
                xy(8., -10.),
                xy(8., 10.),
                xy(0., 5.),
                xy(-8., 10.),
            ],
            FOLDER => vec![
                xy(-10., -8.),
                xy(-3., -8.),
                xy(0., -5.),
                xy(10., -5.),
                xy(10., 8.),
                xy(-10., 8.),
            ],
            _ => {
                ui.painter()
                    .line_segment([xy(-4., -1.), xy(4., -1.)], stroke);
                ui.painter().rect_stroke(
                    Rect::from_min_max(xy(-11., -9.), xy(11., -5.)),
                    1,
                    stroke,
                    StrokeKind::Middle,
                );
                vec![xy(-9., -5.), xy(9., -5.), xy(9., 9.), xy(-9., 9.)]
            }
        };
        ui.painter().add(Shape::closed_line(points, stroke));
        return;
    }
    #[cfg(unix)]
    let i = match i {
        MENU => "☰",
        USER => "◎",
        PEOPLE | EYE => "◉",
        LOCK => "▣",
        KEY => "⚿",
        BACK => "←",
        CLOSE => "×",
        SEARCH => "⚲",
        EDIT => "✎",
        GEAR => "⚙",
        ADD => "+",
        COPY => "⧉",
        PIN => "◆",
        MORE => "⋮",
        WEB => "⊕",
        SHIELD => "◇",
        SIGNOUT => "↪",
        SEND => "➤",
        CHECK => "✓",
        CHAT => "▢",
        MOON => "☾",
        CHANNEL => "◁",
        HIDE => "⊘",
        NEXT => "›",
        BLOCK => "⊗",
        LANG => "A",
        LIST => "≡",
        other => other,
    };
    ui.painter().text(
        p,
        Align2::CENTER_CENTER,
        i,
        FontId::new(size, FontFamily::Name("icons".into())),
        c,
    );
}
pub fn center(ui: &Ui, r: Rect, s: &str, size: f32, c: Color32, bold: bool) {
    ui.painter()
        .with_clip_rect(r.intersect(ui.clip_rect()))
        .text(r.center(), Align2::CENTER_CENTER, s, font(size, bold), c);
}
pub fn line(ui: &Ui, r: Rect, s: &str, size: f32, c: Color32, bold: bool) {
    let mut job =
        text::LayoutJob::simple_singleline(s.replace(['\r', '\n'], " "), font(size, bold), c);
    job.wrap = epaint::text::TextWrapping::truncate_at_width(r.width().max(0.));
    let g = ui.painter().layout_job(job);
    ui.painter()
        .galley(r.left_center() - vec2(0., g.size().y * 0.5), g, c);
}
pub fn paragraph(ui: &Ui, r: Rect, s: &str, size: f32, c: Color32) {
    let mut job = text::LayoutJob::simple(s.to_owned(), font(size, false), c, r.width());
    job.halign = Align::Center;
    let g = ui.painter().layout_job(job);
    ui.painter()
        .galley(r.center() - vec2(0., g.size().y * 0.5), g, c);
}
pub fn tap(ui: &Ui, r: Rect, id: impl Hash) -> Response {
    ui.interact(r, ui.id().with(id), Sense::click())
        .on_hover_cursor(CursorIcon::PointingHand)
}
pub fn child(ui: &mut Ui, r: Rect, id: impl Hash) -> Ui {
    let mut sub = ui.new_child(
        UiBuilder::new()
            .id_salt(id)
            .max_rect(r)
            .layout(Layout::top_down(Align::Min)),
    );
    sub.set_clip_rect(r.intersect(ui.clip_rect()));
    sub
}
pub fn mark(ui: &Ui, p: Pos2) {
    let paint = ui.painter();
    paint.circle_filled(p, 19., rgb(0x87efd2));
    let offset = |a: f32| p + vec2(a.cos() * 14., a.sin() * 6.);
    let points = (0..60)
        .map(|i| p + emath::Rot2::from_angle(-0.65) * (offset(i as f32 * 0.10472) - p))
        .collect();
    paint.add(Shape::closed_line(
        points,
        Stroke::new(2.1f32, rgb(0x11223b)),
    ));
    paint.circle_filled(p, 3., rgb(0x11223b));
    paint.circle_filled(p + vec2(11., -8.), 3.8, rgb(0x11223b));
}

#[derive(Clone, Copy)]
pub struct Palette {
    pub bg: Color32,
    pub panel: Color32,
    pub rail: Color32,
    pub input: Color32,
    pub hover: Color32,
    pub text: Color32,
    pub dim: Color32,
    pub blue: Color32,
    pub border: Color32,
    pub accent: Color32,
    pub outgoing: Color32,
    pub red: Color32,
    pub en: bool,
}
impl Palette {
    pub fn new(light: bool, en: bool) -> Self {
        let shade = |dark, day| rgb(if light { day } else { dark });
        Self {
            bg: shade(0x0d121f, 0xe3edf6),
            panel: shade(0x161e30, 0xffffff),
            rail: shade(0x0e1423, 0x293d50),
            input: shade(0x212b41, 0xeff4f8),
            hover: shade(0x203546, 0xeaf3fa),
            text: shade(0xf1f6fc, 0x192735),
            dim: shade(0xa5b3cd, 0x657f93),
            blue: shade(0x81edce, 0x126951),
            border: shade(0x303d55, 0xc3d3e2),
            accent: shade(0x217966, 0x167260),
            outgoing: shade(0x205249, 0xc2f0df),
            red: shade(0xff8989, 0xca3d4c),
            en,
        }
    }
    pub fn tr<'a>(self, ru: &'a str, en: &'a str) -> &'a str {
        if self.en { en } else { ru }
    }
    pub fn button(self, ui: &Ui, r: Rect, s: &str) -> bool {
        let a = tap(ui, r, ("btn", s));
        fill(
            ui,
            r,
            10,
            if a.is_pointer_button_down_on() {
                rgb(0x65ccb4)
            } else if a.hovered() {
                rgb(0xa0f5dd)
            } else {
                rgb(0x85eacf)
            },
        );
        center(ui, r, s, 16., rgb(0x082722), true);
        a.clicked()
    }
    pub fn link(self, ui: &Ui, r: Rect, s: &str) -> bool {
        let a = tap(ui, r, ("link", s));
        center(
            ui,
            r,
            s,
            15.,
            if a.hovered() { self.text } else { self.blue },
            true,
        );
        a.clicked()
    }
    pub fn tool(self, ui: &Ui, r: Rect, i: &str, tip: &str) -> bool {
        let a = tap(ui, r, ("tool", tip));
        if a.hovered() {
            fill(ui, r, 20, self.hover)
        }
        icon(
            ui,
            r.center(),
            i,
            19.,
            if a.hovered() { self.blue } else { self.dim },
        );
        a.on_hover_text(tip).clicked()
    }
    pub fn row(self, ui: &Ui, r: Rect, i: &str, label: &str, value: &str) -> bool {
        let a = tap(ui, r, ("row", label));
        if a.hovered() {
            fill(ui, r, 0, self.hover)
        }
        let c = if i == SIGNOUT { self.red } else { self.text };
        icon(
            ui,
            r.left_center() + vec2(34., 0.),
            i,
            20.,
            if i == SIGNOUT { self.red } else { self.dim },
        );
        let space = if value.is_empty() { 20. } else { 110. };
        line(
            ui,
            r.shrink2(vec2((61. + space) * 0.5, 0.))
                .translate(vec2((61. - space) * 0.5, 0.)),
            label,
            16.,
            c,
            false,
        );
        if value == ">" {
            icon(ui, r.right_center() - vec2(30., 0.), NEXT, 13., self.dim)
        } else if value == "on" || value == "off" {
            let on = value == "on";
            let p = r.right_center() - vec2(43., 0.);
            fill(
                ui,
                Rect::from_center_size(p, vec2(36., 18.)),
                9,
                if on { self.accent } else { self.dim },
            );
            ui.painter()
                .circle_filled(p + vec2(if on { 9. } else { -9. }, 0.), 7., self.panel);
        } else {
            ui.painter().text(
                r.right_center() - vec2(24., 0.),
                Align2::RIGHT_CENTER,
                value,
                font(15., false),
                self.blue,
            );
        }
        a.clicked()
    }
    pub fn field(
        self,
        ui: &mut Ui,
        r: Rect,
        value: &mut String,
        label: &str,
        i: &str,
        mask: bool,
    ) -> Response {
        let id = ui.id().with(("input", label));
        let focused = ui.memory(|m| m.has_focus(id));
        let search = i == SEARCH;
        let radius = if search { 22 } else { 10 };
        fill(ui, r, radius, if search { self.input } else { self.panel });
        if !search || focused {
            ui.painter().rect_stroke(
                r,
                radius,
                Stroke::new(
                    if focused { 1.6f32 } else { 1.0f32 },
                    if focused { self.blue } else { self.border },
                ),
                StrokeKind::Inside,
            );
        }
        if !i.is_empty() {
            icon(
                ui,
                r.left_center() + vec2(23., 0.),
                i,
                17.,
                if focused { self.blue } else { self.dim },
            );
        }
        let mut inner = r.shrink2(vec2(13., 0.));
        if !i.is_empty() {
            inner.min.x += 30.
        }
        if i == LOCK {
            inner.max.x -= 34.
        }
        inner = Rect::from_center_size(inner.center(), vec2(inner.width(), 23.));
        let mut sub = child(ui, inner, ("edit", label));
        let edit = TextEdit::singleline(value)
            .id(id)
            .font(font(16., false))
            .text_color(self.text)
            .password(mask)
            .char_limit(4096)
            .frame(Frame::NONE)
            .vertical_align(Align::Center)
            .min_size(inner.size())
            .desired_width(inner.width());
        let res = sub.add(edit);
        if value.is_empty() {
            line(ui, inner, label, 16., self.dim, false);
        }
        for (area, side) in [
            (
                Rect::from_min_max(pos2(inner.left(), r.top()), inner.right_top()),
                0,
            ),
            (
                Rect::from_min_max(inner.left_bottom(), pos2(inner.right(), r.bottom())),
                1,
            ),
        ] {
            if tap(ui, area, (label, side)).clicked() {
                res.request_focus()
            }
        }
        if tap(
            ui,
            rect(r.left(), r.top(), inner.left() - r.left(), r.height()),
            ("focus", label),
        )
        .clicked()
        {
            res.request_focus()
        }
        res
    }
    pub fn avatar(self, ui: &Ui, p: Pos2, d: f32, title: &str, key: &str) {
        let colors = [
            0x658add, 0xe37b55, 0x49af95, 0xb17bd9, 0xe26889, 0x439dd3, 0x879a50,
        ];
        let k = key
            .bytes()
            .fold(0usize, |x, b| x.wrapping_mul(31).wrapping_add(b as usize));
        let special = match key {
            "#saved" => Some(SAVE),
            "#archive" => Some(ARCHIVE),
            _ => None,
        };
        let c = if key == "#archive" {
            rgb(0x51677e)
        } else if special.is_some() {
            self.accent
        } else {
            rgb(colors[k % colors.len()])
        };
        ui.painter().circle_filled(p, d / 2., c);
        if let Some(i) = special {
            icon(ui, p, i, d * 0.46, Color32::WHITE)
        } else {
            let initials = title
                .split_whitespace()
                .filter_map(|s| s.chars().next())
                .take(2)
                .collect::<String>()
                .to_uppercase();
            center(
                ui,
                Rect::from_center_size(p, vec2(d, d)),
                &initials,
                d * 0.37,
                Color32::WHITE,
                true,
            );
        }
    }
}
