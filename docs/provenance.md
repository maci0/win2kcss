# Provenance

- 2026-12-25: Marcel requested a standalone library from zine's Windows 2000 theme, usable by any project. Replaced the imported app stylesheets with components under `win2k-*` classes in `src/css/` and optional modules in `src/js/`. Why: the import styled bare elements and zine's own ids, and four diverged copies used different names for the same parts. Edges are now layered 1px gradients under a transparent border instead of `box-shadow`. Evidence: a lab page compared border, `box-shadow` and layered backgrounds at 100, 110, 125, 150 and 175% in Chromium, Firefox and WebKit; only the layers kept the corner pixels of DrawEdge at 100% and stayed one device pixel wide at the other scales. Metrics, colors and glyph shapes were measured from comctl32 5.81.3502 running under Wine with the ISO's Tahoma and Marlett, and from HIVEDEF.INF for the palette. Known gap: Wine, not Windows, drew the parts that belong to user32 (frames, buttons, menus, scroll bars). Verified with `tests/pixels.spec.ts` in the three engines.

- 2026-12-25: Removed the seven imported icons and the imported cursors and drew new ones (`src/icons/`, `src/css/cursors.css`). Why: `icons/start.svg` was close to the Windows logo, and a comparison with user32.dll showed that the imported resize cursors repeat its bitmaps. Both remain in commit 8d276e4, which was already public; rewriting that history needs Marcel's decision.

- 2026-12-25: Marcel asked to merge this library with the theme of zine's `redesign` branch (af5fb1ea) and keep the better version of each part, judged by accuracy, then behavior and keyboard support, then size. "Measured" below means against comctl32 5.81.3502 under Wine; lists were rendered with a test program and compared at 1x and enlarged.
  - Palette: zine's. Real gradient ends and gray text are the default; `win2k-accessible` and `prefers-contrast: more` give 4.5:1. `tests/unit/contrast.test.ts` holds the pairs.
  - Title bar: combined. zine's middle color, so that white text stands on 9:1, drawn in three pieces so that a long title cannot run onto the light end.
  - Target size: zine's. Period heights with a mouse, 36px with a finger; `win2k-accessible` gives 24px and 44px. The first version had 24px everywhere.
  - Edges: this library's background layers. zine's `box-shadow` rings lie over content and scroll bars, and blur at 125%.
  - Selection in lists and trees: zine's. Measured: only the name is highlighted, and it turns gray without focus.
  - List rows: zine's 17px height. Measured.
  - Selected desktop icon: combined. zine's dither, drawn with a mask of the icon so that its shape stays.
  - Focus: combined. Dotted rectangle around the text of check boxes, filled value in drop-down lists, caret alone in fields.
  - Progress without a value: zine's walking blocks, which stand still under `prefers-reduced-motion`.
  - Tool button, vertical separator, gripper, static frame, drag frame, Quick Launch, splitter panes, small Start menu items, flashing task button: new here, after zine's.
  - Tree, tabs, spinner, trackbar, scroll bars, menus: this library's, which were measured pixel by pixel.
  - Verified with the unit, pixel, behavior and safety tests in Chromium, Firefox and WebKit. The reference pictures of `tests/visual.spec.ts` predate the merge and are not yet renewed.

- 2026-12-25: Clicks on the edge of a check box in a list could reach the box below, because its hit area was 25px in rows of 18px. Hit areas of check boxes, radio buttons and caption buttons now follow `--win2k-target`. Covered by "a click on the edge of a control reaches it" in `tests/safety.spec.ts`.

- 2026-12-25: Marcel asked to merge the parts that only zine's site had into this library, so that there is one copy. Added the virtualized list view (`listview.js`, `listview.css`), icon selection and drags (`arrange.js`), the balloon over the tray, the Alt+Tab window and the volume control (`balloon.js`, `switcher.js`, `volume.js`, `extras.css`), and `drag.js`, which follows a pointer for them. Rewritten from zine's `redesign` branch as functions on elements, with these differences: headers that sort are in the tab order; the row height comes from the sheet, so it follows `--win2k-target`; dragged icons are placed in the CSS grid of `win2k-icons` instead of absolute positions, and return to their cells when the desktop grows again; Escape cancels every drag; the balloon has a close button and waits while the pointer is on it. Verified with `tests/listview.spec.ts` and `tests/extras.spec.ts` in Chromium, Firefox and WebKit.
