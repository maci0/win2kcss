# Contributing

Requires [Bun](https://bun.sh) and Docker (browser tests).

```sh
bun install
bun run check   # full CI suite
bun run test    # browser tests (args pass to Playwright)
bun run site    # build _site/
```

Visual regression baselines only match inside the Playwright container started by `bun run test`. After intended visual changes, run `bun run test --update-snapshots` and inspect every committed PNG.

## Scope

Windows 2000 UI parts reusable across projects; app-specific marks, wallpapers, content, and protocols stay in apps. Priority order: accuracy, then behavior and keyboard support, then size.

Nothing may come from Windows (no fonts, bitmaps, icons, cursors, sounds, or tracings). Measure lengths and colors; draw assets from scratch.

## Stylesheets

| Sheet      | Contents                                                                           |
| ---------- | ---------------------------------------------------------------------------------- |
| `tokens`   | Custom properties only                                                             |
| `core`     | First-paint UI: windows, menus, dialogs, buttons, fields, check boxes, scroll bars |
| `shell`    | Desktop, icons, taskbar, Start menu                                                |
| `controls` | Tabs, list boxes, progress bars, trackbars, spinners, balloons, console text       |
| `explorer` | Toolbars, panes, trees, list views, information pane, rename field, status bars    |
| `dialogs`  | Common dialog layouts                                                              |
| `listview` | Virtualized list view additions to `win2k-listview`                                |
| `pickers`  | Calendar, date field, combo box list, IP address, file field, drop area            |
| `displays` | Gauge, history graph, pie, disk stripes, partitions; same colors in every scheme   |
| `screens`  | Logon banner, startup and blue screens, flying paper                               |
| `extras`   | Rubber band, balloon parts, Alt+Tab switcher, volume popup, MDI, palettes          |
| `cursors`  | Pointers                                                                           |
| `xp`       | Windows XP Classic differences under `win2k-xp`; not in the bundle                 |

- Classes start with `win2k-`; parts repeat the component name (`win2k-listview-label`). Private custom properties start with `--_`.
- Derive state from native attributes and ARIA (`disabled`, `aria-selected`, `aria-pressed`, `aria-expanded`, `aria-checked`), never extra classes, except `win2k-inactive`, `win2k-minimized`, `win2k-default`, `win2k-flip`, `win2k-over`, and `win2k-flash` (no ARIA equivalents).
- Draw edges with a transparent border and `background: var(--win2k-raised), var(--sys-face)`, never `box-shadow` (covers content/scrollbars and blurs at 125% zoom).
- Use `--sys-*` for all colors. Pointer-target heights must be `max(period height, var(--win2k-target))`.
- Sheets must be self-contained; glyphs use gradients or `data:` URIs.
- Never style elements lacking a `win2k-` class outside `.win2k` and `[data-theme="win2k"]`.
- Under forced colors, gradient/mask-drawn parts need `forced-color-adjust: none` (tokens map to system colors).
- Stop animations under `prefers-reduced-motion`.

## Modules

- One file per component in `src/js/`: TypeScript compiled to plain ES modules + `.d.ts` in `dist/js/`, zero dependencies. `bun check --no-script` type-checks them; `scripts/build.ts` transpiles modules, emits declarations, and builds `core` and full bundles.
- Functions take existing elements (`listbox(box, { signal })`), add missing `tabindex`/ids, and return APIs only when callers must act on the component. No constructors or classes.
- Every function accepts `{ signal }`; aborting removes all added listeners, timers, and elements.
- Events are bubbling `CustomEvent`s named `win2k:verb` on the target element with data in `detail`, cancelable when preventable. Verbs: `open`, `close`, `change`, `activate`, `select`, `toggle`, `move`, `resize`.
- Set styles via `element.style` (no `unsafe-inline`), no `innerHTML` with data, no `eval`.
- Use pointer events with capture; end drags when the button releases; cancel with Escape.
- Export doc comments become site reference text: state behavior, expected markup, and emitted events.

## API stability

From the first release on, class names, custom properties, exports, and event names only change in major versions. Record removals/renames in `CHANGELOG.md`.

## Change checklist

- Update `site/examples/` and `site/topics/` (site build fails on undocumented classes, properties, or exports).
- Add tests: `tests/pixels.spec.ts` (lengths/colors), `tests/behavior.spec.ts` (modules), or matching spec files.
- Stay within `scripts/sizes.ts` limits.
- Append an entry with rationale and evidence to `docs/provenance.md`.
- Commit messages: one lowercase imperative subject line, with body when rationale is non-obvious.
