use egui::*;
use std::hash::Hash;
use std::sync::Arc;

pub const PHONE: &str = "\u{e717}";
pub const VIDEO: &str = "\u{e714}";
pub const SOUND: &str = "\u{e767}";
pub const SILENT: &str = "\u{e74f}";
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
                "/usr/share/fonts/dejavu-sans-fonts/DejaVuSans.ttf",
                "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf",
                "/usr/share/fonts/noto/NotoSans-Regular.ttf",
            ],
        ),
        (
            "strong",
            FontFamily::Name("strong".into()),
            [
                "C:/Windows/Fonts/seguisb.ttf",
                "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
                "/usr/share/fonts/dejavu-sans-fonts/DejaVuSans-Bold.ttf",
                "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf",
                "/usr/share/fonts/noto/NotoSans-Bold.ttf",
            ],
        ),
        (
            "icons",
            FontFamily::Name("icons".into()),
            [
                "C:/Windows/Fonts/segmdl2.ttf",
                "C:/Windows/Fonts/SegoeIcons.ttf",
                "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
                "/usr/share/fonts/dejavu-sans-fonts/DejaVuSans.ttf",
                "/usr/share/fonts/truetype/noto/NotoSansSymbols2-Regular.ttf",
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
    // Different actions legitimately share a slot across frames (e.g. new
    // chat vs clear search). Keep same-frame ID clash detection intact.
    #[cfg(debug_assertions)]
    ctx.all_styles_mut(|style| style.debug.warn_if_rect_changes_id = false);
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
pub const MATERIAL_ICONS: [&str; 6] = ["photo", "film", "wave", "round", "link", FOLDER];
pub fn icon(ui: &Ui, p: Pos2, i: &str, size: f32, c: Color32) {
    if matches!(i, "photo" | "film" | "wave" | "round" | "link" | HIDE) {
        let k = size / 24.;
        let at = |x, y| p + vec2(x, y) * k;
        let pen = Stroke::new((k * 1.9).max(1.3), c);
        let paint = ui.painter();
        let path = |pts: &[(f32, f32)]| {
            paint.add(Shape::line(
                pts.iter().map(|&(x, y)| at(x, y)).collect(),
                pen,
            ));
        };
        match i {
            HIDE => {
                path(&[
                    (-10., 0.),
                    (-6., -5.),
                    (0., -7.),
                    (6., -5.),
                    (10., 0.),
                    (6., 5.),
                    (0., 7.),
                    (-6., 5.),
                    (-10., 0.),
                ]);
                paint.circle_stroke(p, 3. * k, pen);
                path(&[(-10., -10.), (10., 10.)]);
            }
            "wave" => {
                for (x, h) in [(-9., 3.), (-4.5, 7.), (0., 10.), (4.5, 5.), (9., 3.)] {
                    path(&[(x, -h), (x, h)]);
                }
            }
            "photo" => {
                paint.rect_stroke(
                    Rect::from_min_max(at(-10., -9.), at(10., 9.)),
                    2,
                    pen,
                    StrokeKind::Middle,
                );
                paint.circle_filled(at(4., -4.), k * 1.7, c);
                path(&[(-10., 6.), (-4., -1.), (2., 5.), (6., 2.), (10., 6.)]);
            }
            "link" => {
                path(&[
                    (-3., -4.),
                    (2., -9.),
                    (7., -9.),
                    (10., -6.),
                    (10., -2.),
                    (5., 3.),
                ]);
                path(&[
                    (3., 4.),
                    (-2., 9.),
                    (-7., 9.),
                    (-10., 6.),
                    (-10., 2.),
                    (-5., -3.),
                ]);
                path(&[(-4., 4.), (4., -4.)]);
            }
            _ => {
                if i == "film" {
                    paint.rect_stroke(
                        Rect::from_min_max(at(-11., -8.), at(11., 8.)),
                        2,
                        pen,
                        StrokeKind::Middle,
                    );
                } else {
                    paint.circle_stroke(p, 10. * k, pen);
                }
                paint.add(Shape::convex_polygon(
                    vec![at(-2.5, -4.), at(4., 0.), at(-2.5, 4.)],
                    c,
                    Stroke::NONE,
                ));
            }
        }
        return;
    }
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
        PHONE => "☎",
        VIDEO => "▶",
        SOUND => "♫",
        SILENT => "×",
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
// Only active transitions request more frames. Off-screen rows never register.
pub fn transition(ui: &Ui, id: Id, active: bool) -> f32 {
    if ui.style().animation_time <= 0. {
        return if active { 1. } else { 0. };
    }
    ui.ctx().animate_bool_with_time(id, active, 0.11)
}
pub fn hover_progress(ui: &Ui, a: &Response) -> f32 {
    transition(ui, a.id.with("hover"), a.hovered())
}
pub fn tap(ui: &Ui, r: Rect, id: impl Hash) -> Response {
    ui.interact(r, ui.id().with(id), Sense::click())
        .on_hover_cursor(CursorIcon::PointingHand)
}
pub fn child(ui: &mut Ui, r: Rect, id: impl Hash) -> Ui {
    // Keep auto-generated row IDs independent of optional siblings (e.g. the
    // filtered chat list). Preserve the parent namespace used by id_salt.
    let stable_id = ui.id().with(Id::new(id));
    let mut sub = ui.new_child(
        UiBuilder::new()
            .id(stable_id)
            .max_rect(r)
            .layout(Layout::top_down(Align::Min)),
    );
    sub.set_clip_rect(r.intersect(ui.clip_rect()));
    sub
}
pub fn mark(ui: &Ui, p: Pos2) {
    let paint = ui.painter();
    paint.circle_filled(p, 19., rgb(0x83c9ff));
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
    pub field_edge: Color32,
    pub accent: Color32,
    pub outgoing: Color32,
    pub selected: Color32,
    pub selected_text: Color32,
    pub selected_dim: Color32,
    pub warning: Color32,
    pub red: Color32,
    pub en: bool,
    pub language: u8,
}
const AVATARS: [u32; 7] = [
    0x658add, 0xe37b55, 0x49af95, 0xb17bd9, 0xe26889, 0x439dd3, 0x879a50,
];
const INITIALS: u32 = 0x050e17;
impl Palette {
    pub fn new(light: bool, en: bool) -> Self {
        let shade = |dark, day| rgb(if light { day } else { dark });
        Self {
            bg: shade(0x0e1621, 0xe3edf6),
            panel: shade(0x17212b, 0xffffff),
            rail: shade(0x101922, 0x293d50),
            input: shade(0x242f3d, 0xeff4f8),
            hover: shade(0x202d3a, 0xeaf3fa),
            text: shade(0xf1f6fc, 0x192735),
            dim: shade(0x95aabe, 0x50687b),
            blue: shade(0x70baff, 0x15619a),
            field_edge: shade(0x7892ac, 0x687d90),
            border: shade(0x2b3b4a, 0xc3d3e2),
            accent: shade(0x2b5278, 0x226599),
            outgoing: shade(0x2b5278, 0xd8ebff),
            selected: shade(0x2b5278, 0xd8ebff),
            selected_text: shade(0xf2f6ff, 0x142639),
            selected_dim: shade(0xd5e6f4, 0x364e62),
            warning: shade(0xffcc88, 0x754405),
            red: shade(0xff8989, 0xca3d4c),
            en,
            language: u8::from(en),
        }
    }
    pub fn tr<'a>(self, ru: &'a str, en: &'a str) -> &'a str {
        if self.language >= 1
            && let Some(s) = translated(ru, self.language)
        {
            return s;
        }
        if self.en { en } else { ru }
    }
    pub fn button(self, ui: &Ui, r: Rect, s: &str) -> bool {
        let s = self.tr(s, s);
        let a = tap(ui, r, ("btn", s));
        let hover = hover_progress(ui, &a);
        let shade = if a.is_pointer_button_down_on() {
            self.accent.gamma_multiply(0.82)
        } else {
            self.accent.lerp_to_gamma(self.blue, 0.22 * hover)
        };
        fill(ui, r, 11, shade);
        center(ui, r, s, 16., Color32::WHITE, true);
        a.widget_info(|| WidgetInfo::labeled(WidgetType::Button, ui.is_enabled(), s));
        if a.has_focus() {
            ui.painter().rect_stroke(
                r.shrink(2.),
                9,
                Stroke::new(2_f32, Color32::WHITE),
                StrokeKind::Inside,
            );
        }
        a.clicked()
    }
    pub fn link(self, ui: &Ui, r: Rect, s: &str) -> bool {
        self.link_id(ui, r, s, s)
    }
    pub fn link_id(self, ui: &Ui, r: Rect, s: &str, id: impl Hash) -> bool {
        let a = tap(ui, r, ("link", id));
        center(
            ui,
            r,
            s,
            15.,
            if a.hovered() { self.text } else { self.blue },
            true,
        );
        a.widget_info(|| WidgetInfo::labeled(WidgetType::Button, ui.is_enabled(), s));
        if a.has_focus() {
            ui.painter().rect_stroke(
                r.shrink(2.),
                9,
                Stroke::new(2_f32, self.blue),
                StrokeKind::Inside,
            );
        }
        a.clicked()
    }
    pub fn tool(self, ui: &Ui, r: Rect, i: &str, tip: &str) -> bool {
        let tip = self.tr(tip, tip);
        let a = tap(ui, r, ("tool", tip));
        a.widget_info(|| WidgetInfo::labeled(WidgetType::Button, ui.is_enabled(), tip));
        if a.has_focus() {
            ui.painter().rect_stroke(
                r.shrink(2.),
                12,
                Stroke::new(2_f32, self.blue),
                StrokeKind::Inside,
            );
        }
        let hover = hover_progress(ui, &a);
        if hover > 0. {
            fill(ui, r, 20, self.hover.gamma_multiply(hover));
        }
        icon(
            ui,
            r.center(),
            i,
            19.,
            self.dim.lerp_to_gamma(self.blue, hover),
        );
        a.on_hover_text(tip).clicked()
    }
    pub fn tile(self, ui: &Ui, r: Rect, i: &str, label: &str) -> bool {
        let label = self.tr(label, label);
        let a = tap(ui, r, ("tile", i, label));
        let hover = hover_progress(ui, &a);
        fill(ui, r, 11, self.input.lerp_to_gamma(self.blue, hover * 0.15));
        icon(ui, r.center() - vec2(0., 10.), i, 20., self.blue);
        center(ui, r.translate(vec2(0., 13.)), label, 12.5, self.text, true);
        a.widget_info(|| WidgetInfo::labeled(WidgetType::Button, ui.is_enabled(), label));
        if a.has_focus() {
            ui.painter().rect_stroke(
                r.shrink(2.),
                9,
                Stroke::new(2_f32, self.blue),
                StrokeKind::Inside,
            );
        }
        a.clicked()
    }
    pub fn row(self, ui: &Ui, r: Rect, i: &str, label: &str, value: &str) -> bool {
        let label = self.tr(label, label);
        let a = tap(ui, r, ("row", label));
        let hover = hover_progress(ui, &a);
        if hover > 0. {
            fill(
                ui,
                r.shrink2(vec2(6., 1.)),
                10,
                self.hover.gamma_multiply(hover),
            );
        }
        let danger = matches!(i, SIGNOUT | BLOCK);
        let c = if danger { self.red } else { self.text };
        let ink = if danger { self.red } else { self.blue };
        let pos = r.left_center() + vec2(34., 0.);
        fill(
            ui,
            Rect::from_center_size(pos, vec2(32., 32.)),
            10,
            ink.gamma_multiply(0.13),
        );
        icon(ui, pos, i, 18., ink);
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
            let progress = transition(ui, a.id.with("switch"), value == "on");
            let p = r.right_center() - vec2(43., 0.);
            fill(
                ui,
                Rect::from_center_size(p, vec2(36., 18.)),
                9,
                self.dim.lerp_to_gamma(self.accent, progress),
            );
            ui.painter()
                .circle_filled(p + vec2(18. * progress - 9., 0.), 7., self.panel);
        } else {
            ui.painter().text(
                r.right_center() - vec2(24., 0.),
                Align2::RIGHT_CENTER,
                value,
                font(15., false),
                self.blue,
            );
        }
        a.widget_info(|| WidgetInfo::labeled(WidgetType::Button, ui.is_enabled(), label));
        if a.has_focus() {
            ui.painter().rect_stroke(
                r.shrink(2.),
                9,
                Stroke::new(2_f32, self.blue),
                StrokeKind::Inside,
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
        {
            ui.painter().rect_stroke(
                r,
                radius,
                Stroke::new(
                    if focused { 2.0f32 } else { 1.0f32 },
                    if focused { self.blue } else { self.field_edge },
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
        // Password reveal toggles must not turn a credential into undo history.
        if (mask || i == LOCK || i == KEY)
            && let Some(mut state) = TextEdit::load_state(ui.ctx(), id)
        {
            state.clear_undoer();
            TextEdit::store_state(ui.ctx(), id, state);
        }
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
            rgb(AVATARS[k % AVATARS.len()])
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
                rgb(INITIALS),
                true,
            );
        }
    }
}

fn translated(ru: &str, lang: u8) -> Option<&'static str> {
    use std::{collections::HashMap, sync::LazyLock};
    static WORDS: LazyLock<HashMap<String, [String; 4]>> = LazyLock::new(|| {
        serde_json::from_str(include_str!("../../web/ui/labels.json")).expect("UI labels")
    });
    if lang == 0 {
        return None;
    }
    WORDS
        .get(ru)?
        .get(usize::from(lang - 1))
        .map(String::as_str)
}
pub fn message_count(n: usize, lang: u8) -> String {
    let many = (11..=14).contains(&(n % 100));
    let one = if matches!(lang, 0 | 4) {
        !many && n % 10 == 1
    } else {
        n == 1
    };
    let word = if one {
        "сообщение"
    } else if !many && (2..=4).contains(&(n % 10)) {
        "сообщения"
    } else {
        "сообщений"
    };
    format!("{n} {}", translated(word, lang).unwrap_or(word))
}
#[test]
fn shared_plural_forms() {
    for (n, word) in [
        (1, "сообщение"),
        (2, "сообщения"),
        (5, "сообщений"),
        (11, "сообщений"),
        (21, "сообщение"),
    ] {
        assert_eq!(message_count(n, 0), format!("{n} {word}"));
    }
    assert_eq!(message_count(21, 1), "21 messages");
    assert_eq!(message_count(11, 4), "11 повідомлень");
}

#[cfg(test)]
pub(crate) fn contrast(a: Color32, b: Color32) -> f32 {
    let light = |v: Color32| {
        let [r, g, b, _] = v.to_array().map(|n| {
            let v = f32::from(n) / 255.;
            if v <= 0.04045 {
                v / 12.92
            } else {
                ((v + 0.055) / 1.055).powf(2.4)
            }
        });
        0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05
    };
    let (a, b) = (light(a), light(b));
    a.max(b) / a.min(b)
}

#[test]
fn initials_and_field_edges_are_distinct() {
    for v in AVATARS {
        assert!(contrast(rgb(INITIALS), rgb(v)) >= 4.5);
    }
    for day in [true, false] {
        let t = Palette::new(day, false);
        for bg in [t.input, t.panel] {
            assert!(contrast(t.field_edge, bg) >= 3.);
            assert!(contrast(t.blue, bg) >= 3.);
        }
    }
}

#[derive(serde::Deserialize)]
pub(crate) struct Guide {
    pub privacy: Vec<[String; 2]>,
    pub help: Vec<[String; 2]>,
}
pub(crate) static GUIDE: std::sync::LazyLock<Guide> = std::sync::LazyLock::new(|| {
    serde_json::from_str(include_str!("../../site/guide.json")).expect("Local help")
});
pub(crate) fn help_topic(message: &str) -> Option<usize> {
    let text = message.to_lowercase();
    [
        ["достав", "маршрут", "нет связи", "очеред", "отправить"],
        [
            "камер",
            "микрофон",
            "записать",
            "записи",
            "устройство занято",
        ],
        ["войти", "пароль", "логин", "вход в", "восстановить"],
        ["перевод", "кошел", "xmr", "комисси", "баланс"],
    ]
    .iter()
    .rposition(|words| words.iter().any(|w| text.contains(w)))
}
pub(crate) fn open_help(ui: &Ui, index: usize) {
    ui.data_mut(|m| m.insert_temp(Id::new("context-guide"), index));
    ui.ctx().request_repaint();
}
pub(crate) fn context_help(ui: &mut Ui) {
    let key = Id::new("context-guide");
    let Some(i) = ui.data(|m| m.get_temp::<usize>(key)) else {
        return;
    };
    let Some([title, text]) = GUIDE.help.get(i) else {
        return;
    };
    let close = ui.input_mut(|input| input.consume_key(Modifiers::NONE, Key::Escape));
    let response = Modal::new(key).show(ui.ctx(), |ui| {
        ui.set_width(374.);
        ui.heading(title.as_str());
        ui.add_space(12.);
        ui.label(RichText::new(text).size(16.));
        ui.add_space(16.);
        ui.add_sized([374., 42.], Button::new("Вернуться"))
            .clicked()
    });
    if close || response.inner || response.should_close() {
        ui.data_mut(|m| m.remove::<usize>(key));
        ui.ctx().request_repaint();
    }
    ui.disable();
}
#[test]
fn help_maps_to_static_topics() {
    assert_eq!(help_topic("Камера недоступна"), Some(1));
    assert_eq!(help_topic("Нет связи"), Some(0));
    assert_eq!(help_topic("Повторите перевод"), Some(3));
    assert_eq!(GUIDE.privacy.len(), 5);
    assert_eq!(GUIDE.help.len(), 4);
}
