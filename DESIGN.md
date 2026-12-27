# BismarkVault Design System

Version 1.0 — 27 December 2026

This is the single design system for BismarkVault. It is informed by the
clarity, hierarchy, touch-target, accessibility, and motion principles of
Apple's Human Interface Guidelines, but it uses no Apple assets, icons,
typefaces, screenshots, or copied interface. BismarkVault keeps its approved
identity: white first, restrained gold, very little black, the transparent
black Bismarck mark, and four homepage scenes.

If a new screen conflicts with this document, this document wins unless the
owner explicitly approves an exception and the exception is recorded here.

## 1. Principles

1. **One idea per scene.** A scene has one promise, one explanation, and one
   primary action. Secondary tools stay folded or in the menu.
2. **Content before decoration.** Gold light, glass, and motion may explain
   hierarchy; they must never compete with the document or the decision.
3. **Human control is visible.** Permissions, auditability, approval, and the
   emergency stop are product features, not footer decoration.
4. **Calm consistency.** The same action looks and behaves the same way in
   every module and language.
5. **No invented precision.** Risk, confidence, money, and status must come
   from data or be labelled as an example/estimate.

## 2. Colour

| Token | Value | Use |
| --- | --- | --- |
| `--bv-bg` | `#ffffff` | Primary background |
| `--bv-bg-subtle` | `#f5f5f7` | Alternating scene / nested surface |
| `--bv-surface` | `#ffffff` | Cards and controls |
| `--bv-text` | `#0a0a0a` | Primary text; black is scarce |
| `--bv-text-secondary` | `#424245` | Explanations |
| `--bv-text-tertiary` | `#6e6e73` | Captions only; never essential small text on tinted glass |
| `--bv-gold-text` | `#7c5c06` | Gold text and icons on white |
| `--bv-gold` | `#d4a017` | Decorative gold, large fills, rings |
| `--bv-gold-soft` | `rgba(201,162,39,.12)` | Selected / highlighted background |
| `--bv-border` | `rgba(0,0,0,.08)` | Hairlines |
| `--bv-danger` | `#b3261e` | Destructive / danger text |
| `--bv-warning` | `#8a5a00` | Warning text |
| `--bv-success` | `#1e7a34` | Success text |

Rules:

- White occupies most of every light scene. Pure black is reserved for text,
  the primary capsule, selected proof finding, and Scene 4.
- Bright gold (`#d4a017`, `#e9bd45`) is not body text on white. Use
  `--bv-gold-text` for text/icons.
- Colour never carries meaning alone: pair risk/status colour with a label
  and, where useful, an icon.
- Body text targets WCAG AA contrast (at least 4.5:1); large text and
  essential graphics target at least 3:1.

## 3. Typography

Use the platform system face for Latin scripts and the existing Bismark Kufi /
Noto Arabic fallback stack for Arabic. Do not download a new font without a
licence and performance check.

| Role | Size / line-height | Weight |
| --- | ---: | ---: |
| Caption | 12 / 18 px | 600 |
| Secondary | 14 / 22 px | 400–650 |
| Body | 17 / 28 px | 400 |
| Button / label | 15 / 22 px | 650–750 |
| Card title | 18 / 26 px | 700 |
| Section title | 22 / 30 px | 750 |
| Scene title | 32–50 / 1.18 | 800 |
| Hero | 44–104 / 1.04 LTR, 1.32 RTL | 800 |

- Minimum readable UI text is 12 px. Decorative document mock lines are the
  only exception and must not contain essential instructions.
- Inputs use at least 16 px to prevent automatic zoom on iPhone.
- Arabic is never italic, letter-spaced, or uppercased. Arabic line-height is
  at least 1.55 for headings and 1.7 for body copy.
- Numbers that are compared in columns use tabular numerals. Dates, money,
  identifiers, and mixed-direction values use `dir="ltr"` or bidi isolation
  where their internal order must not change.

## 4. Spacing and layout

The base unit is **4 px**. Normal spacing uses the 8 px rhythm:

`4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128, 160 px`

- Page inline padding: 20 px phone, 32 px tablet, up to 72 px scene desktop.
- Reading column: maximum 1080 px. Scene content: maximum 1240 px.
- Module padding: 24 px phone, 32–40 px desktop.
- Nested card padding: 16–24 px.
- Gap inside a control group: 8 px. Gap between related cards: 16 px.
  Gap between sections: 32 px phone, 48 px desktop.
- Scene block padding: 64–96 px phone, 96–160 px desktop.
- Do not introduce arbitrary spacing such as 7, 13, 18, 22, or 26 px in new
  work. Existing art-directed hero geometry may keep optical adjustments.

Breakpoints:

| Range | Behaviour |
| --- | --- |
| `< 640 px` | One column; one-row top bar; primary action full-width only when it improves reach |
| `640–979 px` | Two columns only where each column remains readable |
| `980–1279 px` | Desktop scene grid; language selector may wrap rather than squeeze |
| `≥ 1280 px` | Full navigation and language names in one row |

## 5. Shape and elevation

| Element | Radius |
| --- | ---: |
| Input / small control | 12 px |
| Nested card / finding | 16 px |
| Module card | 24 px |
| Composer / proof | 32–40 px |
| Capsule / pill | 999 px |

- One hairline border plus one soft shadow maximum. Do not stack heavy
  borders, glows, and shadows on ordinary modules.
- Glass is for the floating bar, hero document, and floating proof chips.
  Ordinary forms use opaque white for legibility.
- The Bismarck mark is transparent black, never inside a black tile. The
  watermark stays behind content and below 8% opacity.

## 6. Controls and touch

- Every interactive target is at least **44 × 44 px**, including language
  buttons, navigation, slider dots, icon buttons, summaries, selects, and
  footer actions. Adjacent targets have at least 8 px separation where the
  layout allows.
- Checkbox/radio artwork may be 24 px, but its label row is at least 44 px.
- Primary action: black capsule with gold disc on light scenes; gold capsule
  with black disc on the black scene. One primary action per scene.
- Secondary action: white or transparent, hairline border, dark/gold-deep
  text. Destructive action: danger text/border and explicit confirmation.
- Press feedback is a maximum `scale(.98)`; hover lift is maximum 2 px and
  only on hover-capable devices.
- Disabled controls remain readable, expose the disabled state, and explain
  what is missing nearby when the reason is not obvious.

## 7. RTL, LTR, and languages

- Use logical CSS properties (`margin-inline`, `padding-inline`,
  `inset-inline`, `border-inline`, `text-align: start`) for new work.
- Mirror navigation flow, drawer origin, progress, and directional arrows.
  Do not mirror logos, flags, clocks, media controls, charts with a fixed
  data axis, or the Bismarck mark.
- Arabic uses the current Syrian flag: green-white-black with three red
  five-pointed stars. Other languages keep flag plus full language name.
- Test Arabic RTL and at least one LTR language at phone and desktop widths
  before delivery. Long German words must wrap or truncate with an accessible
  full label; they must not push controls off-screen.

## 8. Accessibility

- Visible focus: 3 px gold-deep outline with 2 px offset. Focus is never
  removed without an equally visible replacement.
- Every icon-only control has an accessible name. Decorative icons are
  `aria-hidden`. Selected/expanded/busy states use ARIA where native HTML
  does not already expose them.
- Respect `prefers-reduced-motion`: no entrance travel, floating chips,
  scanning, rotation, or smooth scrolling.
- Respect `prefers-reduced-transparency` and `forced-colors`: replace glass
  with opaque surfaces and preserve borders/focus in system colours.
- Content must survive 200% zoom and a 320 px-wide viewport without loss of
  actions or horizontal page scrolling. Tables/code may scroll internally.
- Touch, keyboard, and screen-reader order follow visual order. A modal or
  drawer traps focus while open and returns focus to its opener on close.

## 9. Motion

- Motion explains state: reveal, selection, source highlighting, drawer, and
  press. No perpetual motion in ordinary modules.
- Duration: 160 ms press/hover, 220 ms selection, 360–520 ms reveal,
  maximum 1100 ms for the first hero document entrance.
- Animate `transform` and `opacity` only. Do not animate layout properties.
- The proof document may straighten on scroll; with reduced motion it is
  already straight and fully readable.

## 10. Component rules

- **Top bar:** floating white glass, logo + wordmark, one row on phone,
  full language names on desktop, active item black with gold icon.
- **Hero:** asymmetric copy/document composition, one capsule, one quiet
  link, three floating proof chips maximum, watermark behind.
- **Proof:** document lines and findings highlight together; selected finding
  is black; source text remains readable without animation.
- **Composer:** one white card, document field first, options folded,
  two-page/10,000-character limit stated before submission.
- **Modules:** white card, 24 px radius, title, one description, content.
  No repeated small-print note under every title.
- **Control scene:** the only full black scene; gold is rare and functional.
- **Footer:** light gray, legal links are real 44 px targets, email remains
  one line on phone, no home address or private phone.

## 11. Delivery checklist

Before announcing a visual change complete:

- [ ] Phone width (390 px) and desktop width (1440 px) inspected visually.
- [ ] Arabic RTL and one LTR language inspected.
- [ ] Menu/drawer, language switch, primary action, and one module operated.
- [ ] Logo, Syrian flag, favicon, and four scenes still present.
- [ ] No horizontal page overflow; no clipped essential text.
- [ ] Keyboard focus visible; reduced-motion behaviour checked in code.
- [ ] Typecheck, tests, production build, and secret scan pass.
- [ ] Local result is labelled local until the actual preview/public domain
      passes the same path.
