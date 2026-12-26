# Changelog

Notable changes to this project.

## Unreleased

### Added

- `pickers.css`:
  - `win2k-calendar` and `win2k-datefield`: a month calendar with keyboard control, and a date field that drops one. `calendar()` and `dateField()` follow the first weekday and the names of the reader's language.
  - `win2k-combo`: a text field with a list of suggestions from its `<datalist>`, drawn like the lists of Windows. `combo()` runs it.
  - `win2k-file` and `win2k-drop`: a file field with "Browse..." and an area to drop files on. `fileField()` shows the names.
  - `win2k-ip`: an IP address field with four numbers. `ipAddress()` runs it, and `shortcutKey()` records key combinations in a text field.
  - Time fields in a `win2k-spinner`.
- `displays.css`:
  - `win2k-gauge` and `win2k-graph`: the displays of Task Manager's Performance page, a `<meter>` of ten segments and a history graph on a grid. `graph()` adds values and scrolls the graph.
  - `win2k-pie`, `win2k-diskmap`, `win2k-partitions` and `win2k-legend`: the used space of a disk, the stripes of Disk Defragmenter, and the bars of Disk Management. `diskMap()` draws the stripes from numbers.
- `screens.css`: `win2k-copying` (paper that flies between two folders), `win2k-banner` (the top of a log on dialog), `win2k-startup`, and `win2k-stop` (a blue screen).
- `explorer.css`:
  - Check boxes in trees and lists: `aria-checked` on an item draws one, `tree()` and `listbox()` toggle it with a click or Space and fire `win2k:check`. The tree option `cascade` also changes the items below.
  - `win2k-infopane`: the pane at the left of an Explorer window.
  - `win2k-overflow` and `overflow()`: a toolbar on one line that moves what does not fit into a menu.
- `rename()` and `renamable()`: rename icons and items of trees and lists in place, with F2 or a slow second click.
- `extras.css`: `win2k-mdi`, windows inside a window, which minimize to title bars at its bottom, and `win2k-palette`, a small tool window. `cascade()` and `tile()` arrange the windows of a desktop or of a window.
- `global-extras.min.js`: the classic script of the new modules, beside `global-shell.min.js` and `global-controls.min.js`.
- `--win2k-menu-slide`: how long a submenu slides out from its parent, as in Windows 2000. The default is `0s`, and `prefers-reduced-motion` turns it off.
- `--win2k-menu-delay`: how long a pointer rests before a submenu opens. The default stays `0.4s`.
- Demo: Task Manager has a Performance page that measures the page itself. Disk Defragmenter analyzes and defragments two made up disks. The Run dialog lists its programs, the clock opens a calendar, a menu on the taskbar cascades and tiles windows, and F2 renames desktop icons.

### Changed

- An open submenu stays open while the pointer heads for it across other items.
- Demo: submenus open after 0.1 instead of 0.4 seconds and slide out, which Display Properties > Effects can turn off.
- Icons drawn at up to 20px on screens below 1.4 device pixels per pixel have an outline of a whole pixel and no soft shadow, which makes them sharper. The files in `dist/icons/` carry the rule; other sizes and denser screens look as before.
- Redrew the icons `restart`, `zoom-fit`, `zoom-in`, and `zoom-out`, and removed a stray cable end from `network`.
- Demo: Mines has seven-segment counters, redrawn faces, and centered mines on grid lines, also in forced colors. The Components window is wider and shows every description in full.
- Documentation: long lines of code wrap below their own indent, labels have more contrast, the volume control is shown open, and menus open over the markup below them.

### Fixed

- Demo: windows opened partly outside a small screen.

## 0.11.0 - 2026-12-26

### Fixed

- Fixed empty release notes extraction in `.github/workflows/release.yml`.

## 0.10.1 - 2026-12-26

### Fixed

- Since 0.8.0, Start and taskbar buttons took the padding and border of push buttons while focused or held: the Start button grew by 13px and icons moved by 8px.
- Demo: long names in the Components window end in an ellipsis, and its last row is no longer cut off.

## 0.10.0 - 2026-12-26

### Changed

- Demo and docs site performance: disabled 200ms window zoom animation and 300ms mobile tap delay, added CSS containment, bundled and minified site JS/CSS assets, cached DOM/settings/scheme lookups with diffed CSS variable writes, moved Mines to O(1) precomputed neighbors and counters, and added hover prefetching with instant client-side topic swaps in docs.

## 0.9.0 - 2026-12-26

### Added

- Public `--win2k-ititlebar` (in `tokens.css`), `--win2k-select`, `--win2k-select-focus`, `--win2k-select-disabled` (in `core.css`), `--win2k-tab`, and `--win2k-progress` (in `controls.css`) custom properties so theme bridges and custom markup can draw inactive title bars, combo-box controls, chamfered tabs, and whole-block progress fills without reading private `--_*` variables.

### Fixed

- Styled `<a>` and `<button>` elements carrying `.win2k-listbox-item` (resetting link/button defaults and highlighting `[aria-current]` beside `[aria-selected="true"]`).
- Scoped `.win2k-desktop .win2k-icon` desktop label colors so icons inside `.win2k-window` keep window colors and focus/selection rules always win.
- Lowered `:any-link` color rule specificity to zero inside `.win2k` / `[data-theme="win2k"]`.
- Scaled `.win2k-titlebar` height and `.win2k-groupbox > legend` height with `--win2k-font-size`, applied the library font rule to `.win2k-groupbox`, and added 1px vertical padding to `.win2k-button` so multi-line buttons do not jump on focus or press.
- Added flex layout for `<nav>` and `[role="group"]` children inside `.win2k-toolbar`, `--sys-face` backgrounds on `.win2k-toolbar` and `.win2k-statusbar`, `min-width: 0` on `.win2k-statusbar`, and `margin: 0` on `.win2k-statusbar-pane`.

## 0.8.0 - 2026-12-26

### Added

- Public `--win2k-titlebar`, `--win2k-etched-h`, and `--win2k-etched-v` custom properties in `tokens.css` so theme bridges and custom markup can reuse the active title-bar gradient (honoring `--win2k-title-fade` and optional `--sys-title-mid`) and whole-device-pixel etched dividers without reading private `--_*` variables.
- Radio-backed `.win2k-segmented` / `.win2k-segment` support (`<label class="win2k-segment"><input type="radio">`) for zero-JS segmented controls, with checked latching, focus ring, disabled styling, and forced-colors highlight.

### Fixed

- Reset `align-content` to `normal` on `<th scope="row">` and `<th scope="rowgroup">` in `.win2k-table` so `vertical-align` works like `<td>`.
- Recursed into `:has(...)` in `scripts/native.ts` so `native.css` no longer leaks literal `.win2k-switch` selectors, and mapped `<label>` wrapping `<button role="switch">`.
- Highlighted latched `[aria-current]` `.win2k-tool`, `.win2k-task`, and `.win2k-place` items in forced colors, and added zero-specificity forced-colors highlight for native latched buttons (`button[aria-pressed="true"]`, `button[aria-current]`) in `native.css`.
- Removed the active default-button ring and pressed shift from `:disabled` and `[aria-disabled="true"]` `.win2k-button` elements.

## 0.7.0 - 2026-12-26

### Added

- `.win2k-switch`: toggle switch on `<input type="checkbox">` or `<button role="switch" aria-checked>`, with sunken track, raised 3D thumb, active/disabled dither, forced-colors support, and `native.css` mapping for `[role="switch"]`.
- `.win2k-segmented` and `.win2k-segment`: mutually exclusive toggle button strip with sunken channel and latched dithered selection (`aria-pressed`, `aria-selected`, `aria-checked`).
- `.win2k-split` and `.win2k-split-arrow`: split action and drop-down trigger buttons for both `.win2k-button` and `.win2k-tool`, with linked hover on toolbar split buttons.
- `.win2k-badge` (`.win2k-badge-info`, `.win2k-badge-accent`, `.win2k-badge-error`): compact inline status tags using existing `--sys-*` colors.
- `dark.css`: optional dark color scheme (load after `win2k.css`, add `win2k-dark` next to `win2k`). All text has at least 4.5:1 contrast, including title bars and disabled controls.
- `aria-current` latches a link with `win2k-tool` or `win2k-task`, matching `aria-pressed` on buttons.
- Icons `zoom-in`, `zoom-out`, `zoom-fit`, `microphone`, and `piano` (174 total).

### Changed

- `.win2k-tabs` wraps onto multiple rows when narrow (`flex-wrap: wrap-reverse`); `tabs()` justifies wrapped rows and keeps the selected row beside `.win2k-tab-page`.

### Fixed

- Reset `border` and `border-radius` on `::-webkit-scrollbar-thumb` in `core.css` so host stylesheets setting rounded or bordered global thumbs do not distort Win2K scroll bars.
- Fixed `<th scope="row">` and `<th scope="rowgroup">` in `.win2k-table` styling like sticky column headers; now bold row cells.
- Restored touch scrolling on non-draggable window title bars; only `draggable()` disables touch scrolling.
- Prevented title bars without buttons from expanding to touch target height.
- Kept spinner buttons from staying 15px wide on touch screens.
- Added sizing and disabled styling for inline `<svg>` inside `.win2k-tool`.
- Mapped `--sys-hot` to `LinkText` in forced colors instead of navy.

## 0.6.0 - 2026-12-26

### Added

- `start.svg`: Start button icon (waving window with blue title bar over three colored panes), used in the demo desktop and examples; `logo.svg` unchanged.
- 124 icons (169 total): file types, folders, drives, network, printing, devices, settings, actions, and four overlays (`overlay-shortcut`, `overlay-shared`, `overlay-offline`, `overlay-locked`).
- `--win2k-title-fade`: controls title-bar fade from `--sys-title` to `--sys-title-grad` (like Windows "Fade title bars"; `100%` default, `0%` flat); exposed in demo Display Properties alongside inactive title-bar colors.
- `xp.css`: optional Windows XP Classic sheet (load after `win2k.css`, add `win2k-xp` next to `win2k`). Updates taskbar, toolbar text, sort arrows, sorted columns, and file-dialog places; adds menu shadows and headed list-view groups. Switchable in demo Display Properties; all differences documented.
- `--win2k-disabled`: filter for icons of disabled buttons and menu items.

### Changed

- Snapped edges, ticks, dither patterns, and tree lines to whole device pixels across 50%-400% zoom and display scales.
- Eliminated subpixel text and small-icon offsets in buttons, fields, menus, toolbars, tables, trees, and the taskbar for consistent rows across browsers and scroll containers.
- Hatched held and disabled trackbar thumbs.
- Switched tree lines, toggle boxes, and sort arrows from `--sys-shadow` to `--sys-gray-text` for dark-scheme visibility (standard colors unchanged).
- Hid the size grip on maximized windows.
- Closer to Windows 2000 screenshots:
  - Top-level Start menu rows: 32px with 24px icons (was 36px / 32px).
  - File-dialog selected place is dark and sunken instead of dithered; places are 52px high (was 55px) with touching tool buttons.
  - Etched outline sort arrows.
  - `win2k-volume-scale` draws a left wedge instead of ticks on both sides.
  - Matched original spacing for taskbar separators, grippers, clock, status-pane text, and color swatches.
  - English Start button is 55px wide (was 58px); tighter icon-to-text gap in toolbar/taskbar buttons; active window button has a white line above its dither; Start menu overlaps 4px of the taskbar (was 2px).
  - Icon-only tool buttons are 23px wide (was 24px); tool buttons with text have 5px more right padding.
  - Disabled tool-button icons are embossed instead of faded; dark schemes should set `--win2k-disabled` to fade them.
  - Widened icon labels by 4px so "My Documents" fits on one line.
- Updated README, demo, and docs to name `win2k.min.css` and clarify that 12.1 KB is minified and gzipped.
- `sortable()` keeps `<th scope="rowgroup">` rows at the top of their `<tbody>`.
- `round()` in progress bars and trackbars requires Chrome 125, Firefox 118, or Safari 15.4.

### Fixed

- Menu arrow keys now close pointer-opened submenus so only one item is highlighted.
- Fixed Chromium scrollbar gaps beside arrow buttons in flex and grid containers.
- Forced colors: restored separators, balloon tails/close buttons, sort arrows, drag frames, volume marks, flashing task-button text, readable highlighted disabled menu items, and unfocused selection marks.
- Fixed disabled spinners (white with black arrows), black disabled title-bar buttons and scroll arrows, and missing etched edges on disabled arrows.
- Ladybird: restored missing group-box top lines, unblurred pressed tool buttons, and fixed 1px-tall fields.
- Added dotted focus rings to menu titles, spinner buttons, and links.
- Dark forced colors: fixed black-on-black submenu arrows and missing list-header filler edges.
- Fixed disabled menu items turning black on hover and low contrast when highlighted under `win2k-accessible` or `prefers-contrast: more`.
- Fixed icons in disabled push buttons, taskbar buttons, and menu items keeping their colors.
- Added disabled styling to combo fields, color fields, and places; preserved latched disabled tool-button frames on hover.
- Switched indeterminate check-box marks to `--sys-gray-text` for dark-scheme visibility.
- Eliminated the seam between title text and title bar under pinch zoom or CSS transforms.
- Prevented focusing an off-edge window from scrolling `win2k-desktop`.
- Demo and docs: mobile-fit tables, examples, and toolbar; low-screen window sizing; dark-scheme readability for code, Mines digits, and browser-drawn parts; icon-only crowded task buttons; windows open inside the desktop.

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
