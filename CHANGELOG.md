# Changelog

All notable changes to this project will be documented in this file.

## 0.1.0 - 2026-12-25

First standalone release.

### Stylesheets

- `tokens.css`: Windows Standard system color tokens, layered 1 px bevel edges (`--win2k-raised`, `--win2k-pressed`, `--win2k-frame`, `--win2k-sunken`, `--win2k-etched`, `--win2k-raised-thin`, `--win2k-sunken-thin`), arrow and tick glyphs, and scale-aware `--win2k-px` / `--win2k-target` / `--win2k-zoom`.
- `core.css`: windows, title bars, caption buttons, zoom animation, menus, dialogs, push buttons, fields, editable combo boxes, check boxes, radio buttons and scroll bars.
- `shell.css`: desktop, desktop icons, taskbar, bands, Quick Launch, tray and Start menu.
- `controls.css`: tabs, list boxes, progress bars (determinate and walking indeterminate), trackbars, spinners, balloons, callouts and console text.
- `explorer.css`: toolbars, vertical separators, grippers, splitter panes, trees, list views, sortable headers and status bars.
- `listview.css`: virtualized multi-column list view styles.
- `dialogs.css`: message box, wizard, waiting dialog, property sheet, Find, Print, Page Setup, File, Font and Color dialog layouts.
- `extras.css`: rubber-band selection, tray balloon, Alt+Tab window switcher and volume flyout.
- `cursors.css`: original period-style pointer shapes as `data:` SVGs.
- `native.css`: generated sheet applying the theme to plain HTML elements without classes.
- `win2k.css`: combined bundle of all component stylesheets.
- Modes: `.win2k-accessible` (4.5:1 contrast, 24 px / 44 px targets) and `.win2k-accurate` (unchanged 1999 values), plus `prefers-contrast`, `forced-colors`, `prefers-reduced-motion` and coarse pointer support.

### Modules and scripts

- Zero-dependency ES modules with generated `.d.ts` declarations: `enhance`, `auto`, `window` (`draggable`, `resizable`, `clamp`, `isMaximized`, `toggleMaximize`, `moveWithKeys`, `zoomTitle`), `desktop` (`desktop`, `clock`), `dialog` (`openDialog`, `messageBox`), `menu` (`menubar`, `menuButton`, `contextMenu`, `createMenu`, `menuLabel`), `list` (`listbox`, `icons`), `listview`, `arrange`, `tabs`, `tree`, `spinner`, `splitter`, `table` (`sortable`), `tooltip` (`tooltips`), `balloon`, `switcher` and `volume`.
- Classic scripts sharing global `win2k`: `global.min.js`, `global-shell.min.js` and `global-controls.min.js`.

### Icons and packaging

- 44 original 32x32 SVG icons in `dist/icons/`.
- Zig package (`build.zig`, `build.zig.zon`, `dist/win2kcss.zig`) embedding every built file, `version` and `license`.
- Interactive desktop demo and reference documentation site.
