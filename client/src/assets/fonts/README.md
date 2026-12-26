# Fonts in this snapshot

The live app bundles Noto Kufi Arabic (Regular / SemiBold /
ExtraBold, subset woff2, SIL Open Font License 1.1). The font
binaries are third-party files and are excluded from this snapshot;
the `@font-face` rules in `client/src/theme.css` therefore use
`local()` fallbacks — a locally installed Noto Kufi Arabic or Noto
Sans Arabic if present, otherwise the system Arabic face. The UI
stays fully readable either way; only the Arabic display face
changes.

To restore the bundled look, download Noto Kufi Arabic from Google
Fonts (OFL 1.1), place subset woff2 files in this directory, and
point each `@font-face` `src` back at
`url("./assets/fonts/<file>.woff2") format("woff2")`. Keep the OFL
licence text with the font files when you redistribute them.
