# Changelog

Notable changes to this project.

## 0.1.4 - 2026-12-25

### Changed

- Redrew all 44 library icons (`src/icons/*.svg`) and 5 demo Mines icons (`site/icons/*.svg`) with higher 3D illustration detail: perspective housing depth, cast shadows, specular highlights, and finer surface features across hardware, folders, documents, dialogs, toolbar actions, and Mines glyphs.
- Refreshed `README.md` screenshots and `site/social.png` with the updated icons and documentation layout.

### Fixed

- Removed horizontal scrolling from documentation code blocks by widening the article column (`960px`, keeping prose at `72ch`), wrapping long code lines cleanly, and moving the `Copy` button into a dedicated `.code-bar` header strip with the language label so it never overlaps code.

## 0.1.3 - 2026-12-25

### Changed

- Redrew all 44 library icons (`src/icons/*.svg`) and 5 demo Mines icons (`site/icons/*.svg`) with richer shading, highlights, and depth on a 32x32 grid.
- Added high-resolution desktop, component, and documentation screenshots to `README.md` and refreshed `site/social.png`.

### Fixed

- Fixed `.win2k-start-banner` gradient direction and padding after `rotate: 180deg` so dark navy sits behind white text at the bottom without clipping, snapped the `.win2k-taskbar` top highlight to `--win2k-px`, and inset `.win2k-start:focus-visible` outline (`-3px`).
- Fixed `.win2k-select:focus-visible` dropdown arrow turning white against the gray button face by decoupling arrow color from `currentColor`.
- Fixed the site's Components Explorer pane layout (removed conflicting CSS grid on `.win2k-panes`) and kept icon-plus-name cells on one line.
- Added right padding to documentation code blocks so the floating `Copy` button does not overlap code text.

### Removed

- Removed Zig packaging (`build.zig`, `build.zig.zon`, `dist/win2kcss.zig`, and Zig build/check/release steps).

## 0.1.2 - 2026-12-25

### Fixed

- Use a stroked vector path for `--win2k-tick` at `@media (resolution > 1dppx)` for a cleaner HiDPI checkmark.
- Smooth `.win2k-radio` circular rings/dot and `.win2k-trackbar-ticks` pointed thumb diagonals via `--_aa` (`0.25px` at `resolution > 1dppx`, `0px` at 1x).
- Align `.win2k-select` and `.win2k-edit[list]` dropdown buttons to `--win2k-edge` / `--win2k-px`, removing the gap inside the sunken border on fractional HiDPI scales.
- Use `--win2k-px` for `.win2k-trackbar-ticks` marks (fixing doubled/uneven ticks at fractional scales) and for `.win2k-tooltip`, `.win2k-callout`, and `.win2k-balloon` borders.
- Append `?v=<version>` to site stylesheet and script links so GitHub Pages updates bypass browser cache immediately.

## 0.1.1 - 2026-12-25

### Fixed

- Render smooth vector SVG paths at `@media (resolution > 1dppx)` for `.win2k-close`, `.win2k-help`, `--win2k-tick`, and `cursors.css`, eliminating jagged staircases on HiDPI displays while keeping 1x bitmaps pixel-exact.
- Drop `shape-rendering='crispEdges'` on axis-aligned `.win2k-minimize`, `.win2k-maximize`, and `.win2k-restore` glyphs so stroke weights stay symmetric at fractional HiDPI scales (125%, 150%, 175%) and remain exact at 1x and 2x.
- Fill disabled `.win2k-radio` buttons with `--sys-face` and tint their checked dot with `--sys-gray-text`.

## 0.1.0 - 2026-12-25

First standalone release.

### Stylesheets

- `tokens.css`: Windows Standard colors, layered 1 px bevels (`--win2k-raised`, `--win2k-pressed`, `--win2k-frame`, `--win2k-sunken`, `--win2k-etched`, `--win2k-raised-thin`, `--win2k-sunken-thin`), arrow/tick glyphs, `--win2k-px`, `--win2k-target`, `--win2k-zoom`.
- `core.css`: windows, title bars, caption buttons, zoom animation, menus, dialogs, buttons, fields, combo boxes, check boxes, radios, scroll bars.
- `shell.css`: desktop, icons, taskbar, bands, Quick Launch, tray, Start menu.
- `controls.css`: tabs, list boxes, progress bars (determinate/indeterminate), trackbars, spinners, balloons, callouts, console text.
- `explorer.css`: toolbars, separators, grippers, splitter panes, trees, list views, sortable headers, status bars.
- `listview.css`: virtualized multi-column list view.
- `dialogs.css`: message box, wizard, waiting dialog, property sheet, Find, Print, Page Setup, File, Font, Color dialogs.
- `extras.css`: rubber-band selection, tray balloon, Alt+Tab switcher, volume flyout.
- `cursors.css`: original `data:` SVG pointers.
- `native.css` (generated plain-HTML sheet) and `win2k.css` (combined bundle).
- Modes: `.win2k-accessible` (4.5:1 contrast, 24/44 px targets), `.win2k-accurate` (1999 values), `prefers-contrast`, `forced-colors`, `prefers-reduced-motion`, coarse pointers.

### Modules and scripts

- Zero-dependency ES modules (with `.d.ts`): `enhance`, `auto`, `window` (`draggable`, `resizable`, `clamp`, `isMaximized`, `toggleMaximize`, `moveWithKeys`, `zoomTitle`), `desktop` (`desktop`, `clock`), `dialog` (`openDialog`, `messageBox`), `menu` (`menubar`, `menuButton`, `contextMenu`, `createMenu`, `menuLabel`), `list` (`listbox`, `icons`), `listview`, `arrange`, `tabs`, `tree`, `spinner`, `splitter`, `table` (`sortable`), `tooltip` (`tooltips`), `balloon`, `switcher`, `volume`.
- Classic scripts sharing `win2k`: `global.min.js`, `global-shell.min.js`, `global-controls.min.js`.

### Icons and packaging

- 44 original 32x32 SVG icons in `dist/icons/`.
- Zig package (`build.zig`, `build.zig.zon`, `dist/win2kcss.zig`) embedding files, `version`, and `license`.
- Interactive desktop demo and reference site.
