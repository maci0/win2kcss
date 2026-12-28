# Changelog

Notable changes to this project.

## Unreleased

### Added

- Icons: `access-point`, `network-switch`, `modem-fiber`, `usb-hub`, `smartphone`, `tablet`, `smartwatch`, `printer-3d`, `robot-vacuum`, `air-purifier`, and `coffee-machine`; 216 in all.

## 0.15.0 - 2026-12-28

### Added

- Icons: 30 sign-in providers (`brand-google`, `brand-github`, `brand-gitlab`, and others) and `cards`; 205 in all. The docs show the providers in a sign-in dialog.
- `win2k-startup-foot`: a notice in `<small>` at the lower left.

### Changed

- Icons: more detail at 32px, and a second drawing in whole pixels at 16px for every icon, sharp at every display scale. Safari no longer shows a soft, shrunken 32px drawing on dense screens.
- `win2k-startup`: the picture and the name grow with the screen, the picture by whole icon sizes and not below 190px; the progress bar keeps its colors in every scheme, and a name over two lines is centered.
- `win2k-monitor`: a CRT with a recessed bezel, buttons, a neck, and a foot.
- `analogClock()`: raised hour marks on whole pixels and beveled hands. `timeZoneMap()`: real coastlines, with the band over the land.
- `screenSaver()`: shaded pipes with joints, round stars, and full resolution in `preview()` on dense screens. While the kind is `"none"`, the canvas is clear and shows `--sys-desktop`.
- Menus with pictures: the text of every item starts at the same place.
- Labelled switches stand 4px apart, like check boxes.
- `win2k-taskbar`: window buttons narrower than 48px show only the icon, two always have room, and Quick Launch hides what does not fit.
- `win2k-infopane`: at most 55% of the width. The Open and Font dialogs move their buttons below the fields on narrow screens.
- `win2k-taskbar`: in two or more rows, the window buttons share the rows so that all fit, and the tray fills the height. Their widths are whole pixels. On touch screens, buttons that do not fit get another row; elsewhere the bar scrolls.
- `tile()`: no tile is narrower than 160px, so on a phone windows keep their titles.
- Touch screens: fields have the text size of their labels. On iOS they keep 16px, because it zooms in on smaller text.
- `desktop()`: a click on the desktop or one of its icons leaves no window active, as in Windows.
- A double click no longer selects the text of list, tree, and header items.
- Text of buttons, menus, tabs, fields, lists, trees, and tables stands on the pixel row Windows 2000 used. The fallback fonts take the line metrics of Tahoma through `@font-face` rules in `tokens.css`, so it also does without Tahoma.
- `win2k-gauge`: the meter grows with its box and lights more segments, whole ones only.
- `win2k-fields`: labels share a baseline with their controls; those without text are centered. A long label wraps and leaves its field at least 60px.
- `win2k-segmented`: segments that do not fit go to a second row. They ran over each other.
- Lists of the Font dialog and of `win2k-simple-combo` show whole rows.
- Docs: code wraps with a hanging indent, names of up to 20 characters stay whole, and reference tables stack in narrow columns instead of scrolling sideways.
- `win2k-datefield`: the border surrounds the field and its button, so an error frame does too. A date takes the room of plain text in every browser, and its current part has the colors of a selection. In Firefox a filter replaces the system's highlight; where a policy blocks `data:` images, the highlight stays. With a larger target size it grows with its button. As in Windows, no dotted ring surrounds it, except on touch screens.
- `win2k-edit`: a number field shows no arrows of the browser (`win2k-spinner` has its own), a search field has a clear button like the close button of a window, except in Firefox, and placeholders have one color in every browser. The current part of a date has the colors of a selection, with `pickers.css` or `native.css` and without `win2k-datefield` too.
- `native.css` covers `datetime-local`, `month`, and `week` fields, and the current part of a date.
- `win2k-paper`: the margin is dotted in Ladybird too.
- The fallback fonts cover Roboto and Helvetica, so text also stands on the right pixel row on Android and iOS.
- Demo desktop: redrawn cards in Solitaire, new proportions in Paint, Character Map, Mines, Display Properties, and Date/Time; Mines marks wrong flags, a pressed cell looks open, the press follows the pointer, a held number presses the covered cells around it, and mines are outlined on dark cells; larger targets on touch screens in Character Map and Paint; Date/Time opens with today selected; the dark schemes load `dark.css`.

### Fixed

- Arrow heads are whole and symmetric at every zoom step and display scale.
- Forced colors: pressed, focused, and selected states of combo boxes, spinners, date fields, partitions, thumbnails, header buttons, and tool buttons.
- Fields with a `list` attribute look like the other combo boxes in forced colors.
- Text of list view headers and cells, spinner halves, and table rows line up at 0, 24, and 36px targets.
- `win2k-console`: one line high without text.
- `listview()`: the width of the box decides about the two-line rows. A scroll bar one pixel wider, as in Firefox, switched to them earlier.
- Calendar: the ring beside "Today" keeps its width beside long text, a stray pixel on the selected day, gaps in the line under the weekdays at fractional scales, and the ring around today in forced colors.
- Safari: date fields were 2px higher than other fields, and disabled dates kept a lighter gray than other disabled text with `win2k-accessible`.
- Chromium: plain time fields were 3px higher than other fields.
- `win2k-spinner`: a time field without a set width no longer covers its "AM" with the buttons.
- Chrome on macOS and Android: scroll bars have their arrow buttons.
- Android: date and time fields no longer show the arrow of the browser beside or under their own buttons, and their text starts where other text does. On iOS it is no longer centered.
- Firefox: the thumb of scroll bars is gray and shows on every background. It had the color of the face, faint on white and invisible on a dialog wherever scroll bars lie over the content, as on Windows 11 and macOS.
- `native.css` and `win2k-listbox` on a `<select multiple>`: the selected row of a focused list is readable in dark schemes, disabled rows and lists are gray, rows grow with the target size, Firefox shows one focus ring, group headings are upright, and Firefox on macOS shows the scroll bar of other lists.
- `native.css`: text fields are 21px high like `win2k-edit`, not 27px, `<hr>` is as wide as the fields, and table cells with a check box have the padding of the class. Every element now has the exact look of its class.
- Fields the browser filled in keep their edge, colors, and drop-down button. Every browser takes the background pictures of such a field and gives it a color of its own.
- `win2k-select`: the open list highlights one row, not also the current one, while you move with the keys; the rows of a group are indented; Safari shows no shadow, headings like those of Chromium, and no ellipsis.
- Safari: selected text stands on `--sys-sel`. It was paler.
- The current part of a date takes `--sys-sel-text`, so it is readable on a light `--sys-sel`. In Firefox it has the colors of a selection in dark schemes too.
- Safari: a date without a value shows in the color of a placeholder.
- Dates and times stand on the row of the text in drop-down lists on sharp screens too. They were half a pixel lower.
- iOS: text keeps its size when the phone is turned.
- `win2k-tooltip` in running text stays one box instead of breaking over two lines.
- `win2k-listview`: the name of a file stays beside its picture in a narrow list.
- Demo desktop: Character Map has its 16 columns beside the wider scroll bar of Firefox.
- iOS: radio buttons are no longer clipped to a circle, color swatches are square, slider thumbs cast no shadow, and disabled sliders, color fields, and IP address fields no longer fade.
- Phones that also take a pen: 36px targets in Firefox, which reports a fine pointer there.
- `win2k-media`: when the bar wraps, the volume stays beside its button.
- Tooltips, balloons, and callouts take their border from `--sys-info-text`, which shows in dark schemes.
- `win2k-dark`: frames of thumbnails and previews are visible, and progress bars and switches have 3:1 contrast on the face.
- Title bar gradients blend in sRGB, as Windows drew them. Browsers blend colors from `color-mix()` in Oklab.
- Forced colors: dividers in dialogs, gray disabled buttons, fields, file fields, and trackbars, one focus ring for every field, and drop-down lists with the height, text, and arrow of the other combo boxes.
- Forced colors: tool buttons and `win2k-place` are flat until hovered; lists, headings, and panes share one line instead of stacking two; every field, button, and menu title gets the same frame under the pointer; text stands on the same pixels as in the standard look; the line under the title of `win2k-infopane` shows; the Start button looks pressed while its menu is open.
- Forced colors in Firefox: group boxes keep their frames, and menus, combo boxes, tools, and segments use the colors of the parts they draw. File fields, grippers, and the lines above details and wizard buttons have the color of other fields and lines, and a focused drop-down list shows its focus. Chromium: the calendar icon of a plain date field shows on black.
- Forced colors: one line, not two, between tabs, segments, title bar buttons, the halves of split buttons, and a title bar and the frame below it; the selected tab opens into its page; displays, swatches, color fields, and sliders have the same edge on every side; `win2k-monitor` keeps its colors.
- Forced colors: buttons, tools, menu titles, and lists show focus as one solid ring; the highlight of a menu item stays inside the menu frame; what is on and disabled turns gray; pressed drop-down and spin buttons keep their lines; file, date, and color fields get the frame under the pointer.
- The "Browse..." button of `win2k-file` gets the frame of a focused button.
- Focus rings stay off the icons of taskbar buttons, the arrow of a pressed split button, and the names in `win2k-places`.
- Dragging over `win2k-partition` no longer selects its text.
- `win2k-pie`: the outline takes the frame color of the scheme, as the legend does. Forced colors: a line below the strip of `win2k-partition`, which can be as dark as the window.
- Underlines run through descenders, so the line of an access key like "g" or "p" shows.
- Forced colors: the Start menu stands where it does in the standard look, the line above the buttons of `win2k-wizard` is as thick as other dividers, and a window, whose title bar shows that it is active, gets no focus ring. Demo desktop: cells in Mines and colors in Paint have single lines.
- Pressed check boxes and radio buttons turn gray, pressed column headings move their text, and pressed menu titles sink.
- `win2k-tip`: the buttons stay on the right when they wrap.
- `<hr class="win2k-separator">` outside menus is as wide as the fields and stands 7px from its neighbors.
- Text areas show whole rows.
- `win2k-graph`: lines at 0 and at the maximum have full strength.
- The strip of `win2k-partition` and the outline of `win2k-monitor` are sharp at every zoom step and position.
- Docs: long code is no longer cut off on paper, code that fits never gets a scroll bar, and deeply nested code keeps its hanging indent on phones. Topics always have a scroll bar, as in HTML Help, so lines break at the same place on every page. The scroll bar of the contents no longer covers the longest title, and on narrow screens the contents show one scroll bar and boxes level with their titles.
- A title bar too narrow for its buttons cuts the icon instead of the close button.
- `win2k-tree`: in rows taller than 16px, the line of a branch starts at the icon of its parent, not 4 to 14px below it.
- Firefox and Safari: a window as narrow as its content, like a palette with `min-width: min-content`, keeps its title instead of cutting 12px off it.
- Safari: the thumb of a scroll bar is at least 17px long, as in Chrome. In long lists it was a line or missing.
- `win2k-select`: a focused list fills its value also after a click, in every browser, and not while its list is open, as in Windows.
- Title bars fade under their buttons when the title leaves no room before them, instead of changing color in a step. The title of `win2k-palette` stands level with its button at 24 and 36px targets.
- `win2k-stop` in a page: the space below the text equals that above it.
- `win2k-fields`: a button stands level with the list or field beside it at 24 and 36px targets, not 1 or 2px lower.
- `win2k-ip`: the four parts have equal widths in whole pixels, whatever the width of a dot.
- Ladybird: `win2k-gauge` shows its segments; group boxes in columns are no longer 2px higher than elsewhere; the browser's clock stays off the buttons of a time field, and its text starts where that of other fields does; the text of lists stays centered at 24 and 36px targets; short text in `win2k-details` does not scroll; text in its box stands on 13px lines, as elsewhere; the pattern on a held slider is sharp at every position, and what follows `win2k-trackbar` is no longer 2px higher.
- `taskbar()`: rows follow the pointer with larger targets too, and `win2k:resize` reports the real height.
- Demo desktop: the keys of Calculator, the columns of Solitaire at every window size, and the gaps in the score of Mines are equal to the pixel. The tools of Paint stand on whole pixels. Tiled windows cover the desktop, Date/Time fits a phone 760px high, a low Components window shows its list on phones, and the columns of Trash and Disk Defragmenter keep their widths when the contents change.
- `controls.css` + `enhance-core.ts`: added `position: relative` on `.win2k-split` so sibling `.win2k-menu` popups anchor directly beneath the split button, and auto-wired `.win2k-split-arrow[aria-haspopup]` via `menuButton()` in `enhanceCore()` / `enhance()`.
- `controls.css` + `expandlist.ts`: `.win2k-expandlist-item` now expands and highlights on `:has(> .win2k-expandlist-head[aria-expanded="true"])` alongside `[aria-selected="true"]`, and `expandList()` only writes `aria-selected` on rows carrying `role="option"` or `aria-selected`, enabling WAI-ARIA-valid disclosure lists without nested-interactive or disallowed-attribute errors.

## 0.14.0 - 2026-12-27

### Changed

- Performance:
  - `list.ts` and `listview.ts`: lazy `typeahead()` scanning without intermediate array copies and per-`setItems` row label caching on virtualized list views.
  - `arrange.ts`: snapshotted icon bounding rects on rubber-band `pointerdown` and `Set`-based diffed selection updates.
  - `window.ts`: cached window bounds and bar dimensions on `draggable()` `pointerdown` to avoid per-move layout reads.
  - Demo desktop: scanline `Uint32Array`/`Int32Array` flood fill in Paint, deferred DOM initialization for hidden programs (`calc`, `charmap`, `defrag`, `mines`, `paint`, `solitaire`), `DocumentFragment` batching and O(1) selection in Character Map, and `loading="lazy"` on hidden window, Start menu, and closed dialog icons.
  - Build and test loop: pre-filtered unmapped rules in `scripts/native.ts`, parallelized non-bundler file I/O in `scripts/build.ts` and `scripts/site.ts`, cached CSS reads in `scripts/site.ts`, and scaled local Playwright worker/CPU allocation via `os.availableParallelism()` while keeping CI at 2 workers.
- Condensed repository Markdown documentation and code comments; added deterministic performance regression tests (`tests/unit/perf.test.ts` and browser work-counter assertions).

### Fixed

- Demo Task Manager: pre-populated `Totals` and `Loaded (K)` rows, populated stats immediately when opening the Performance tab, aligned `.win2k-gauge` height with `.win2k-graph`, and applied `tabular-nums` to eliminate layout shift on tab switch and live ticks.

## 0.13.0 - 2026-12-27

### Added

- `splitter()`: `aria-orientation="horizontal"` support (vertical drag and ArrowUp/ArrowDown pane resizing).

### Fixed

- CSS:
  - Invalid `background` on `.win2k-tip-heading` (etched divider now renders).
  - `@media (prefers-reduced-motion: reduce)` specificity on indeterminate progress bars.
  - Scoped `[data-kind]` (`displays.css`) and `::-webkit-scrollbar-button` (`core.css`) to `.win2k` / `[data-theme="win2k"]`.
  - `.win2k-splitter::before` hit area (24px under `.win2k-accessible`), rebar gripper hit area, 16px `.win2k-mmc-head` icons with ellipsis titles, and coarse-pointer targets on tray icons, trackbars, switches, tabs, segments, balloons, and multi-row taskbars.
  - `.win2k-listview` selection over `.win2k-icon`/`.win2k-thumb`, disabled/indeterminate listview checkboxes, `.win2k-perms` checkbox centering, `.win2k-flash` focus/press contrast, `.win2k-palette` title bar under `.win2k-accurate`, `.win2k-menu-more` in submenus/Start menus, `.win2k-file`/`.win2k-drop` disabled states, `.win2k-select` disabled options, Safari `::-webkit-list-button` and `<details>` tree markers, Firefox `scrollbar-color` contrast, and seamless `@keyframes win2k-glide` looping.
  - Forced-colors and dark-mode contrast/borders on `.win2k-accessible`, `.win2k-color`, `.win2k-partition`, `.win2k-analog`, `.win2k-switcher`, `.win2k-over`, `--win2k-cursor-text`, disabled tabs/segments/spinners/split arrows, and `[aria-current="false"]` guards.
- Modules:
  - Hardened `track()` capture/detach/signal/multi-touch handling; guarded all entrypoints against pre-aborted `AbortSignal`s; prevented double-init in `enhance()` and `enhanceCore()`.
  - `menu.ts`: personalized menu collapse on navigation/hover, native `:disabled` items, radio group scoping, Tab closing, and hover timer cleanup.
  - `desktop.ts`: taskbar system menu Restore/Move/Size/Maximize on minimized windows, unadopted `minimize()`, and MDI restore button tracking; `window.ts` preserves `z-index` on restore/cancel.
  - `spinner.ts` abort/re-entry timers and `readOnly`/`step="any"`, `tooltip.ts` unique IDs and `aria-describedby` preservation, and edge cases in `list.ts`, `listview.ts`, `tree.ts`, `arrange.ts`, `tabs.ts`, `balloon.ts`, and `volume.ts`.
  - `calendar.ts` DST bug and Escape focus return, `combo.ts` error/IME/reposition safety, `ip.ts` paste/caret guards, `rename.ts` re-entrancy/abort cleanup, `overflow.ts` separator order, `media.ts` window scrub release, `reorder.ts` click/Escape/tfoot/ghost cleanup, `screensaver.ts` Top Layer popover and dismissal re-entry, `taskbar.ts` auto-hide timer, `transfer.ts` activedescendant IDs, and `whatsthis.ts` click-block reset and ARIA linkage.
- Build, packaging, site, and tests:
  - `scripts/native.ts` emits `--win2k-progress` and `@keyframes win2k-walk` and wraps retargeted rules for zero specificity; classic script `import.meta.url` fallback; `scripts/modules.ts` inline doc comments and unique heading IDs; `scripts/site.ts` HTML entity unescaping and `win2k-core` listing; `package.json` `sideEffects` and minified `types` exports.
  - Demo desktop `arrange()` wiring, hidden clock/screen-saver pauses, Solitaire double-click/clock cleanup, Calculator unary/operator chaining and `CE` error reset, Mines timer/touch cleanup, Character Map font inheritance, and docs SPA toolbar/prefetch/mobile scroll.
  - Duplicate example IDs; bumped `forced-colors` visual viewport to 4000px; expanded CSP, focus, grid-token, horizontal splitter, and widget tests.

## 0.12.1 - 2026-12-27

### Added

- `displays.css`: public `--win2k-graph-grid` layer token (12px whole-device-pixel Task Manager history grid) and `--win2k-graph-grid-color` override (default `#008040`), shared with `.win2k-graph`.

## 0.12.0 - 2026-12-27

### Added

- Core bundle (`win2k-core.css` / `win2k-core.min.css`, `core.js` / `core.min.js` / `core.d.ts`, `auto-core.js` / `auto-core.min.js`, `global-core.min.js`, and `win2kcss/core` package export): essential UI sheets (`tokens`, `core`, `shell`, `controls`, `explorer`, `dialogs`, `cursors`) and core modules (`enhanceCore as enhance`, windows, desktop, dialogs, menus, lists, tabs, trees, spinners, splitters, sorting, tooltips) alongside the full `win2k` bundle.
- `dialogs.css` + `dialog.js`, `tip.js`, `transfer.js`:
  - `win2k-details` + `details()` (and `messageBox({ details })`): expandable technical details below dialog buttons.
  - `win2k-steps`: setup-style step list with completed ticks and active arrow.
  - `win2k-transfer` + `transfer()`: dual-list Add/Remove/Move chooser.
  - `win2k-tip*` + `tipOfTheDay()`: Tip of the Day dialog card and controller.
- `controls.css` + `permissions.js`, `expandlist.js`, `media.js`:
  - `win2k-perms` + `permissions()`: Security-tab mutually exclusive Allow/Deny permission grid.
  - `win2k-expandlist*` + `expandList()`: Add/Remove Programs expanding list rows.
  - `win2k-media*` + `mediaBar()`: transport buttons, LCD timer, seek bar, and volume control for `<audio>` and `<video>`.
- `explorer.css` + `reorder.js`, `list.js`:
  - `win2k-rebar`, `win2k-drag-ghost`, `win2k-drop-mark`, `reorderColumns()`, and `reorderBands()`: drag-and-drop column and toolbar band reordering (with Alt+Arrow keyboard support on bands).
  - `win2k-thumbs`, `win2k-thumb`, `win2k-thumb-frame`, and `win2k-infopane-preview`: Explorer thumbnail grid with preview pane.
  - `win2k-mmc-pane` and `win2k-mmc-head`: Management Console split header layout.
- `displays.css` + `clock.js`: `win2k-analog` + `analogClock()` and `win2k-tzmap` + `timeZoneMap()` for Date/Time Properties.
- `screens.css` + `screensaver.js`: `win2k-monitor*`, `win2k-screensaver`, and `screenSaver()` (Starfield, Marquee, 3D Pipes, and fullscreen preview).
- `extras.css` + `whatsthis.js`, `menu.js`, `taskbar.js`:
  - `win2k-whatsthis` + `whatsThis()`: title-bar `?` button and Shift+F1 context help.
  - `win2k-menu-more` and `data-rare` / `rare: true`: personalized menus hiding rare items behind a bottom chevron.
  - `win2k-taskbar-handle`, `--win2k-taskbar-rows`, and `taskbar()`: multi-row resizable and auto-hiding taskbar.
- `pickers.css`:
  - `win2k-calendar` and `win2k-datefield`: keyboard month calendar and drop-down date field; `calendar()` and `dateField()` follow locale first weekday and names.
  - `win2k-combo` + `combo()`: Windows-styled `<datalist>` suggestion list on a text field.
  - `win2k-file`, `win2k-drop`, and `fileField()`: file field with "Browse...", drop zone, and chosen filename display.
  - `win2k-ip` + `ipAddress()` (four-octet IP input) and `shortcutKey()` (key-combination recorder).
  - Time inputs inside `win2k-spinner`.
- `displays.css`:
  - `win2k-gauge` (10-segment `<meter>`) and `win2k-graph` + `graph()` (scrolling gridded history graph), matching Task Manager Performance.
  - `win2k-pie`, `win2k-diskmap` + `diskMap()`, `win2k-partitions`, and `win2k-legend`: disk usage pie, defragmenter stripes, and partition bars.
- `screens.css`: `win2k-copying` (flying paper), `win2k-banner` (logon dialog header), `win2k-startup`, and `win2k-stop` (blue screen).
- `explorer.css`:
  - Tree/list check boxes via `aria-checked`: `tree()` (with `cascade`) and `listbox()` toggle on click/Space and emit `win2k:check`.
  - `win2k-infopane`: left Explorer details pane.
  - `win2k-overflow` + `overflow()`: single-line toolbar moving overflowing items into a menu.
- `rename()` and `renamable()`: in-place renaming of icons, tree items, and list rows via F2 or slow second click.
- `extras.css`: `win2k-mdi` (child windows minimizing to bottom title bars), `win2k-palette` (small tool window), and `cascade()`/`tile()`.
- `global-extras.min.js`: classic script for the new modules, alongside `global-shell.min.js` and `global-controls.min.js`.
- `--win2k-menu-slide` (submenu slide duration; default `0s`, off under `prefers-reduced-motion`) and `--win2k-menu-delay` (hover open delay; default `0.4s`).
- Demo: Date/Time window (analog clock and time zone map), Display Properties Screen Saver tab and What's This? help, personalized Start > Programs menu, resizable/auto-hiding taskbar, reorderable Components columns, Calculator, Paint, Character Map, Solitaire, Task Manager Performance page (live page metrics), Disk Defragmenter (two simulated disks), Run dialog suggestions, clock calendar popup, taskbar Cascade/Tile menu, and F2 icon renaming.

### Changed

- Migrated `src/js/*.ts` and `site/js/*.ts` from JSDoc-typed JS to TypeScript compiled to ES modules + `.d.ts` in `dist/js/`.
- Open submenus stay open while the pointer moves diagonally toward them across sibling items.
- Demo: submenus open after 0.1s (was 0.4s) and slide out (toggleable in Display Properties > Effects).
- `dist/icons/` SVGs use whole-pixel outlines without soft shadows at `<=20px` on `<1.4dppx` displays for sharpness; larger sizes and denser displays unchanged.
- Redrew `restart`, `zoom-fit`, `zoom-in`, and `zoom-out`; removed stray cable end from `network`.
- Demo: Mines uses seven-segment counters, redrawn faces, and grid-centered mines (including forced colors); wider Components window shows full descriptions.
- Docs: wrapped code lines align under their indent, higher-contrast labels, open volume example, and menus open above following markup.

### Fixed

- Demo: prevented windows from opening partly off-screen on small viewports.

## 0.11.0 - 2026-12-26

### Fixed

- Empty release notes extraction in `.github/workflows/release.yml`.

## 0.10.1 - 2026-12-26

### Fixed

- Regression from 0.8.0 where focused/held Start and taskbar buttons inherited push-button border/padding (+13px Start width, +8px icon shift).
- Demo: ellipsized long names and bottom-row clipping in the Components window.

## 0.10.0 - 2026-12-26

### Changed

- Site performance: disabled 200ms window zoom and 300ms mobile tap delay, added CSS containment, bundled/minified site JS/CSS, cached DOM/settings/scheme lookups with diffed CSS variable writes, moved Mines to O(1) precomputed neighbors/counters, and added hover prefetching with client-side topic swaps in docs.

## 0.9.0 - 2026-12-26

### Added

- Public `--win2k-ititlebar` (`tokens.css`), `--win2k-select`, `--win2k-select-focus`, `--win2k-select-disabled` (`core.css`), `--win2k-tab`, and `--win2k-progress` (`controls.css`) tokens for custom markup and theme bridges without reading private `--_*` variables.

### Fixed

- Styled `<a>`/`<button>` `.win2k-listbox-item` elements (resetting native chrome and highlighting `[aria-current]` alongside `[aria-selected="true"]`).
- Scoped `.win2k-desktop .win2k-icon` label colors so icons inside `.win2k-window` keep window colors and focus/selection rules win.
- Lowered `:any-link` color specificity to zero inside `.win2k` / `[data-theme="win2k"]`.
- Scaled `.win2k-titlebar` and `.win2k-groupbox > legend` height with `--win2k-font-size`, applied library font to `.win2k-groupbox`, and added 1px vertical padding to `.win2k-button` so multi-line buttons do not jump on focus/press.
- Added flex layout for `<nav>`/`[role="group"]` in `.win2k-toolbar`, `--sys-face` backgrounds on `.win2k-toolbar`/`.win2k-statusbar`, `min-width: 0` on `.win2k-statusbar`, and `margin: 0` on `.win2k-statusbar-pane`.

## 0.8.0 - 2026-12-26

### Added

- Public `--win2k-titlebar`, `--win2k-etched-h`, and `--win2k-etched-v` tokens in `tokens.css` (honoring `--win2k-title-fade`, optional `--sys-title-mid`, and device-pixel snapping).
- Zero-JS radio-backed `.win2k-segmented` / `.win2k-segment` (`<label class="win2k-segment"><input type="radio">`) with latching, focus ring, disabled styling, and forced-colors highlight.

### Fixed

- Reset `align-content: normal` on `<th scope="row">` / `<th scope="rowgroup">` in `.win2k-table` so `vertical-align` matches `<td>`.
- Recursed into `:has(...)` in `scripts/native.ts` to stop leaking `.win2k-switch` selectors into `native.css` and map `<label>` wrapping `<button role="switch">`.
- Added forced-colors highlight for latched `[aria-current]` `.win2k-tool`/`.win2k-task`/`.win2k-place` and zero-specificity native `button[aria-pressed="true"]`/`button[aria-current]` in `native.css`.
- Removed default-button ring and pressed shift from `:disabled` / `[aria-disabled="true"]` `.win2k-button`.

## 0.7.0 - 2026-12-26

### Added

- `.win2k-switch`: toggle switch on `<input type="checkbox">` or `<button role="switch" aria-checked>` with sunken track, 3D thumb, active/disabled dither, forced colors, and `native.css` `[role="switch"]` mapping.
- `.win2k-segmented` / `.win2k-segment`: mutually exclusive toggle strip with sunken channel and dithered latched state (`aria-pressed`, `aria-selected`, `aria-checked`).
- `.win2k-split` / `.win2k-split-arrow`: split action and drop-down buttons for `.win2k-button` and `.win2k-tool`, with linked toolbar hover.
- `.win2k-badge` (`.win2k-badge-info`, `.win2k-badge-accent`, `.win2k-badge-error`): inline status tags using `--sys-*` colors.
- `dark.css` (`.win2k-dark` after `win2k.css`): dark scheme with >=4.5:1 text contrast, including title bars and disabled controls.
- `aria-current` latches links carrying `win2k-tool` or `win2k-task`, matching `aria-pressed` on buttons.
- Icons `zoom-in`, `zoom-out`, `zoom-fit`, `microphone`, and `piano` (174 total).

### Changed

- `.win2k-tabs` wraps into multiple rows when narrow (`flex-wrap: wrap-reverse`); `tabs()` justifies wrapped rows and places the selected row beside `.win2k-tab-page`.

### Fixed

- Reset `border` and `border-radius` on `::-webkit-scrollbar-thumb` in `core.css` so host styles do not distort Win2K scroll bars.
- Styled `<th scope="row">` / `<th scope="rowgroup">` in `.win2k-table` as bold row cells instead of sticky column headers.
- Restored touch scrolling on non-draggable title bars; only `draggable()` sets `touch-action: none`.
- Prevented buttonless title bars from expanding to touch-target height, and let spinner buttons widen on touch screens.
- Added sizing and disabled styling for inline `<svg>` in `.win2k-tool`.
- Mapped `--sys-hot` to `LinkText` in forced colors instead of navy.

## 0.6.0 - 2026-12-26

### Added

- `start.svg`: Start button icon (waving window over three colored panes) used in demo and examples; `logo.svg` unchanged.
- 124 icons (169 total): file types, folders, drives, network, printing, devices, settings, actions, and four overlays (`overlay-shortcut`, `overlay-shared`, `overlay-offline`, `overlay-locked`).
- `--win2k-title-fade` (`100%` default, `0%` flat) controlling title-bar gradient fade; exposed in demo Display Properties alongside inactive title-bar colors.
- `xp.css` (`.win2k-xp` after `win2k.css`): Windows XP Classic overrides (taskbar, toolbar text, sort arrows, sorted columns, file-dialog places, menu shadows, list-view groups), switchable in demo Display Properties.
- `--win2k-disabled`: filter for icons in disabled buttons and menu items.

### Changed

- Snapped edges, ticks, dithers, and tree lines to whole device pixels across 50%-400% zoom/scales.
- Removed subpixel text and small-icon offsets across buttons, fields, menus, toolbars, tables, trees, and taskbar.
- Hatched held and disabled trackbar thumbs.
- Switched tree lines, toggle boxes, and sort arrows from `--sys-shadow` to `--sys-gray-text` for dark schemes (standard colors unchanged).
- Hid size grip on maximized windows.
- Closer to Windows 2000 measurements:
  - Top-level Start menu rows: 32px with 24px icons (was 36px/32px).
  - File-dialog selected place is dark/sunken (not dithered); places are 52px high (was 55px) with touching tool buttons.
  - Etched outline sort arrows; `win2k-volume-scale` draws a left wedge instead of dual ticks.
  - Matched taskbar separator, gripper, clock, status-pane, and color-swatch spacing; 55px English Start button (was 58px); tighter icon-text gap; white top line on active task dither; Start menu overlaps 4px of taskbar (was 2px).
  - Icon-only tool buttons: 23px wide (was 24px); labeled tool buttons gain 5px right padding; disabled tool icons emboss instead of fading (dark schemes set `--win2k-disabled`).
  - Widened icon labels by 4px so "My Documents" fits on one line.
- Updated README, demo, and docs to reference `win2k.min.css` and clarify minified+gzipped size (12.1 KB).
- `sortable()` keeps `<th scope="rowgroup">` rows at the top of each `<tbody>`.
- `round()` in progress bars and trackbars requires Chrome 125, Firefox 118, or Safari 15.4.

### Fixed

- Menu arrow keys close pointer-opened submenus so only one item highlights.
- Fixed Chromium scrollbar gaps beside arrow buttons in flex/grid containers.
- Forced colors: restored separators, balloon tails/close buttons, sort arrows, drag frames, volume marks, flashing task text, readable highlighted disabled menu items, and unfocused selection marks; dark forced colors fixed black-on-black submenu arrows and missing header filler edges.
- Fixed disabled spinners, title-bar buttons, scroll arrows, etched disabled arrows, combo/color fields, places, latched tool-button hover frames, and colored icons in disabled buttons/menus.
- Ladybird: restored group-box top lines, unblurred pressed tool buttons, and fixed 1px-tall fields.
- Added dotted focus rings to menu titles, spinner buttons, and links.
- Fixed disabled menu items turning black on hover and low contrast when highlighted under `win2k-accessible` or `prefers-contrast: more`.
- Switched indeterminate check-box marks to `--sys-gray-text` for dark schemes.
- Eliminated title-text/title-bar seam under pinch zoom or CSS transforms; prevented off-edge window focus from scrolling `win2k-desktop`.
- Demo/docs: mobile-fit tables/examples/toolbar, low-screen window sizing, dark-scheme readability for code/Mines/native parts, icon-only crowded task buttons, and in-bounds window opening.

## 0.5.1 - 2026-12-26

### Fixed

- Scoped `[aria-sort]` sort-arrow selectors in `explorer.css` to `:is(.win2k-header-item, .win2k-table th)` to avoid leaking onto unrelated tables.
- Removed horizontal scroll bar on docs contents tree.

## 0.5.0 - 2026-12-26

### Changed

- Redrew all 44 `src/icons/` and 5 Mines icons with finer detail and Windows 2000 shading (top-left light, dark right/bottom edges, hard offset shadows, square windows, muted colors; no gloss, glow, or soft ground shadows). Filenames and 32x32 size unchanged.

### Fixed

- Demo desktop hides `#welcome` pre-paint when "Show this at startup" is unchecked and closes it through the desktop shell.

## 0.4.2 - 2026-12-26

### Fixed

- `native.css` styles `<option>` and `<option>:checked` inside `select[multiple]`/`select[size]` with `--sys-window`/`--sys-window-text` and `--sys-sel`/`--sys-sel-text`.

## 0.4.1 - 2026-12-26

### Fixed

- Cleared default `:focus` outline on `.win2k-window:focus` for programmatically focused windows (e.g. Welcome on load).
- Styled `.win2k-select` drop-down popups (`::picker(select)` / `option`) under `@supports (appearance: base-select)` with `overflow-clip-margin: content-box`.
- Hid non-selectable `Custom` scheme option in demo Display Properties when a preset is active.

## 0.4.0 - 2026-12-26

### Changed

- Unified text padding across `.win2k-edit`, `.win2k-select`, `textarea.win2k-edit`, `.win2k-listbox-item`, `.win2k-statusbar-pane`, `.win2k-console`, `.win2k-tree-label`, `.win2k-table td`, and `#notepad-text`; added 2px `.win2k-simple-combo` label spacing.
- Upgraded 22 `src/icons/` SVGs (3D bevels, highlights, 16px legibility, white-rimmed `info`/`question` balloons) and renewed baselines, README screenshots, and `site/social.png`.

### Fixed

- Added `flex: none` to Chromium `::-webkit-calendar-picker-indicator` so overflowing `.win2k-edit[list]` text clears the arrow button by 3px.
- Fixed `.win2k-balloon::after` and `.win2k-balloon-over::after` `clip-path` for uniform 1px tail borders.
- Set `min-height: 17px; align-content: center` on `.win2k-header-item, .win2k-table th` for `.win2k-accessible` sortable buttons.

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
