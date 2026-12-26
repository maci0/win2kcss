# Changelog

Notable changes to this project.

## Unreleased

### Added

- `start.svg`, an icon for the Start button: a waving window with a blue title bar over three colored panes. The demo desktop and the examples use it; `logo.svg` is unchanged.
- 124 icons, 169 in total: file types, folders, drives, network, printing, devices, settings, actions, and four overlays (`overlay-shortcut`, `overlay-shared`, `overlay-offline`, `overlay-locked`) to lay over another icon.
- `--win2k-title-fade` sets how far title bars fade from `--sys-title` to `--sys-title-grad`, as "Fade title bars" did in Windows: `100%` by default, `0%` for one flat color. The demo's Display Properties has a check box for it and colors for inactive title bars.
- `xp.css`, an optional sheet for the look Windows XP had with the Windows Classic theme. Load it after `win2k.css` and put `win2k-xp` next to `win2k`. It changes the taskbar, toolbar text, sort arrows, sorted columns, and the places of file dialogs, and adds menu shadows and headed groups in list views. The demo's Display Properties switches it; the documentation lists every difference.
- `--win2k-disabled`, the filter for icons of disabled buttons and menu items.

### Changed

- Edges, ticks, dither patterns, and tree lines are whole device pixels at more zoom steps and display scales, from 50% to 400%.
- Text and small icons no longer start between two pixels in buttons, fields, menus, toolbars, tables, trees, and the taskbar, so rows look the same in every browser and scroll container.
- The trackbar thumb is hatched while held or disabled.
- Tree lines, toggle boxes, and sort arrows use `--sys-gray-text` instead of `--sys-shadow`, and stay visible on dark schemes. The standard colors are the same.
- A maximized window has no size grip.
- Closer to screenshots of Windows 2000:
  - The first level of the Start menu has 32px rows with 24px icons (were 36px and 32px).
  - The selected place in a file dialog is dark and sunken instead of dithered, and places are 52px high (were 55px). Its tool buttons touch.
  - The sort arrow is an etched outline.
  - `win2k-volume-scale` draws a wedge left of the trackbar instead of ticks on both sides.
  - Separators, grippers, and the clock of the taskbar, the text of status panes, and color swatches are spaced like the originals.
  - The Start button is 55px wide in English (was 58px), text starts closer to the icon in toolbar and taskbar buttons, the window button in use has a white line above its dither, and the Start menu covers 4px of the taskbar (was 2px).
  - Tool buttons with only an icon are 23px wide (were 24px), and those with text have 5px more room on the right.
  - Icons of disabled tool buttons are embossed instead of faded. Dark schemes should set `--win2k-disabled` to fade them.
  - Icon labels are 4px wider, so "My Documents" fits on one line.
- The README, demo, and documentation name `win2k.min.css` and say that its 12.1 KB is minified and gzipped.
- `sortable()` keeps a `<th scope="rowgroup">` row on top of its table body.
- `round()` in the progress bar and trackbar needs Chrome 125, Firefox 118, or Safari 15.4.

### Fixed

- Arrow keys in a menu close the submenu a resting pointer opened, so only one item is highlighted.
- Scroll bars of flex and grid boxes had a gap beside each arrow button in Chromium.
- In forced colors mode separators, balloon tails and close buttons, sort arrows, drag frames, volume marks, and the text of a flashing task button were missing, a highlighted disabled menu item was unreadable, and an unfocused selection had no mark.
- Disabled spinners were white with black arrows. Disabled title bar buttons and scroll arrows were black, and disabled arrows lacked their etched edge.
- Ladybird: the top line of group boxes was missing, pressed tool buttons were blurred, and fields could be 1px too high.
- Focus shows on menu titles, spinner buttons, and links that had no dotted line.
- Forced colors on a dark theme: submenu arrows were black on black, and the filler of list headers had no edge.
- A disabled menu item under a resting pointer turned black, and a highlighted one was hard to read with `win2k-accessible` or `prefers-contrast: more`.
- Icons in disabled push buttons, taskbar buttons, and menu items kept their colors.
- Disabled combo fields and color fields looked enabled, disabled places had no disabled look, and a disabled latched tool button lost its frame on hover.
- The mark of an indeterminate check box uses `--sys-gray-text`, and stays visible on dark schemes.
- A line showed between title text and the rest of the title bar under a pinch zoom or a CSS transform.
- Focus on a window outside the edge of `win2k-desktop` scrolled the desktop.
- Documentation and demo: tables, examples, and the toolbar fit phones, and windows fit low screens. Code, Mines digits, and browser-drawn parts are readable on dark schemes, crowded task buttons show only their icon, and windows open inside the desktop.

## 0.5.1 - 2026-12-26

### Fixed

- Scoped `[aria-sort]` sort-arrow selectors in `explorer.css` to `:is(.win2k-header-item, .win2k-table th)` so loading `win2k.css` never leaks sort arrows onto unrelated `[aria-sort]` tables outside `.win2k` / `[data-theme="win2k"]`.
- The contents tree of the documentation site no longer shows a horizontal scroll bar.

## 0.5.0 - 2026-12-26

### Changed

- Redrew all 44 icons in `src/icons/` and the 5 Mines icons with more detail, such as window contents, page text and pictures, drive bays, roof tiles, and coastlines. File names and the 32x32 size are unchanged.
- Moved the icon style closer to Windows 2000: light from the top left, dark right and bottom edges, hard offset shadows, square windows, and muted colors, without gloss, glow, or soft ground shadows.

### Fixed

- The demo desktop no longer flashes the Welcome window before first paint when "Show this at startup" is unchecked, and closes it through the desktop shell.

## 0.4.2 - 2026-12-26

### Fixed

- `native.css` now styles `<option>` and `<option>:checked` inside list-box selects (`select[multiple]`, `select[size]`) with `--sys-window`/`--sys-window-text` and `--sys-sel`/`--sys-sel-text`, preventing dark text on navy selection backgrounds.

## 0.4.1 - 2026-12-26

### Fixed

- Removed the browser default `:focus` outline on `.win2k-window:focus` when windows receive programmatic focus on open (such as the Welcome window on page load).
- Styled `.win2k-select` drop-down popups (`::picker(select)` and `option`) under `@supports (appearance: base-select)` so supported browsers render a sharp Windows 2000 drop-down list instead of an unstyled native OS popup menu, with `overflow-clip-margin: content-box` to prevent text overflow over the arrow button.
- Hid the non-selectable `Custom` option in the demo Display Properties scheme picker whenever a named color scheme is active.

## 0.4.0 - 2026-12-26

### Changed

- Unified horizontal and vertical text padding across `.win2k-edit`, `.win2k-select`, `textarea.win2k-edit`, `.win2k-listbox-item`, `.win2k-statusbar-pane`, `.win2k-console`, `.win2k-tree-label`, `.win2k-table td`, and `#notepad-text`, plus 2px label spacing in `.win2k-simple-combo`.
- Upgraded 22 SVG icons in `src/icons/` with deeper 3D bevels, highlights, and clearer 16px silhouettes, including white-rimmed speech balloons for `info` and `question`.
- Renewed visual baselines, README screenshots, and `site/social.png`.

### Fixed

- Prevented Chromium's `::-webkit-calendar-picker-indicator` from shrinking on overflow (`flex: none`) so `.win2k-edit[list]` text clears the painted dropdown button by 3px.
- Corrected `.win2k-balloon::after` and `.win2k-balloon-over::after` `clip-path` geometry for uniform 1px tail borders with no seam.
- Changed `.win2k-header-item, .win2k-table th` to `min-height: 17px; align-content: center` so sortable header buttons fit cleanly under `.win2k-accessible`.

## 0.3.1 - 2026-12-26

### Fixed

- `native.css` now restores `display: none` for `[hidden]`, closed `<dialog>`, and closed `[popover]` elements so author-origin `display` rules on native controls never reveal hidden markup.

## 0.3.0 - 2026-12-25

### Added

- Standalone `.win2k-disclosure` (`<details>` / `<summary>`) with the 9px boxed toggle, `.win2k-kbd` raised keycap, and horizontal `.win2k-splitter[aria-orientation="horizontal"]`.
- `native.css` now also styles `dialog[open]`, `details`, and `kbd` inside `.win2k` / `[data-theme="win2k"]`.

### Fixed

- Reset `scrollbar-width` and `scrollbar-color` inside `@supports selector(::-webkit-scrollbar)` so host apps that set standard scrollbar properties globally do not disable Win2K beveled scrollbars in Chromium and WebKit.

## 0.2.0 - 2026-12-25

### Changed

- Extracted shared internal DOM and event helpers (`src/js/dom.js`) across library modules, reducing production code by 108 lines and shrinking `js/index` by 144 B gzip and `css/win2k` by 8 B gzip.
- Deduplicated build and site script helpers (`scripts/build.ts`, `scripts/native.ts`, `scripts/site.ts`), scrollbar selectors (`src/css/core.css`), site stylesheet rules, and color derivation in `site/js/desktop.js`.
- Condensed repository documentation and code comments and stripped inline XML comments from shipped SVG icons.

## 0.1.4 - 2026-12-25

### Changed

- Redrew all 44 `src/icons/*.svg` and 5 `site/icons/*.svg` icons with richer 3D detail (perspective depth, cast shadows, specular highlights, finer surface features).
- Refreshed `README.md` screenshots and `site/social.png`.

### Fixed

- Eliminated horizontal scrolling on doc code blocks: widened articles to `960px` (prose at `72ch`), wrapped long lines, and moved `Copy` into a `.code-bar` header strip with the language label.

## 0.1.3 - 2026-12-25

### Changed

- Redrew all 44 `src/icons/*.svg` and 5 `site/icons/*.svg` icons on a 32x32 grid with layered shading and highlights.
- Added high-resolution desktop, component, and doc screenshots to `README.md` and refreshed `site/social.png`.

### Fixed

- Fixed `.win2k-start-banner` gradient and bottom padding under `rotate: 180deg`, snapped `.win2k-taskbar` top highlight to `--win2k-px`, and inset `.win2k-start:focus-visible` outline (`-3px`).
- Decoupled `.win2k-select:focus-visible` dropdown arrow from `currentColor` so it stays dark against the button face.
- Removed conflicting CSS grid on the site's Components Explorer `.win2k-panes` and kept icon-plus-name cells single-line.
- Added right padding to doc code blocks to clear the floating `Copy` button.

### Removed

- Removed Zig packaging (`build.zig`, `build.zig.zon`, `dist/win2kcss.zig`, and Zig build/check/release steps).

## 0.1.2 - 2026-12-25

### Fixed

- Switched `--win2k-tick` to a stroked vector path at `@media (resolution > 1dppx)`.
- Smoothed `.win2k-radio` rings/dot and `.win2k-trackbar-ticks` thumb diagonals via `--_aa` (`0.25px` at `>1dppx`, `0px` at 1x).
- Aligned `.win2k-select` and `.win2k-edit[list]` dropdown buttons to `--win2k-edge`/`--win2k-px`, removing the sunken-border gap at fractional HiDPI scales.
- Switched `.win2k-trackbar-ticks` marks (fixing doubled/uneven ticks) and `.win2k-tooltip`/`.win2k-callout`/`.win2k-balloon` borders to `--win2k-px`.
- Appended `?v=<version>` to site CSS/JS links to bypass GitHub Pages browser cache on release.

## 0.1.1 - 2026-12-25

### Fixed

- Added vector SVG paths at `@media (resolution > 1dppx)` for `.win2k-close`, `.win2k-help`, `--win2k-tick`, and `cursors.css`, keeping 1x bitmaps pixel-exact.
- Dropped `shape-rendering='crispEdges'` on `.win2k-minimize`, `.win2k-maximize`, and `.win2k-restore` so strokes stay symmetric at fractional HiDPI scales (125%, 150%, 175%) and exact at 1x/2x.
- Filled disabled `.win2k-radio` with `--sys-face` and tinted its checked dot with `--sys-gray-text`.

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
