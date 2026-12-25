# Contributing

You need [Bun](https://bun.sh), and Docker for the browser tests. Zig is optional.

```sh
bun install
bun run check   # everything CI runs
bun run test    # only the browser tests; arguments go to Playwright
bun run site    # builds _site/
```

Pictures for visual regression only match in the Playwright container, which `bun run test` starts. After an intended change, run `bun run test --update-snapshots` and look at every picture you commit.

## What belongs here

Parts of the Windows 2000 interface that more than one project can use. An app's own mark, wallpaper, content and protocol stay in the app. Where there is a choice, accuracy comes first, then behavior and keyboard support, then size.

Nothing may come from Windows: no fonts, bitmaps, icons, cursors or sounds, and no tracing of them. Measure lengths and colors, draw pictures yourself.

## Stylesheets

| Sheet      | Holds                                                                                        |
| ---------- | -------------------------------------------------------------------------------------------- |
| `tokens`   | Custom properties only                                                                       |
| `core`     | What a first paint needs: windows, menus, dialogs, buttons, fields, check boxes, scroll bars |
| `shell`    | Desktop, icons, taskbar, Start menu                                                          |
| `controls` | Tabs, list boxes, progress bars, trackbars, spinners, balloons, console text                 |
| `explorer` | Toolbars, panes, trees, list views, status bars                                              |
| `dialogs`  | Layouts of the common dialogs                                                                |
| `listview` | What the virtualized list view adds to `win2k-listview`                                      |
| `extras`   | Rubber band, balloon parts, Alt+Tab switcher, volume popup                                   |
| `cursors`  | Pointers                                                                                     |

- Classes start with `win2k-`. A part of a component repeats its name: `win2k-listview-label`. Private custom properties start with `--_`.
- State comes from native attributes and ARIA (`disabled`, `aria-selected`, `aria-pressed`, `aria-expanded`, `aria-checked`), never from a class of its own. The exceptions are `win2k-inactive`, `win2k-default`, `win2k-flip` and `win2k-flash`, which ARIA has no words for.
- An edge is a transparent border with `background: var(--win2k-raised), var(--sys-face)`. Do not draw edges with `box-shadow`: it lies over content and scroll bars, and blurs at 125% zoom.
- Every color is a `--sys-*` property. Every height a pointer has to hit is `max(period height, var(--win2k-target))`.
- A sheet refers to no other file. Glyphs are gradients or `data:` URIs.
- Rules must not touch elements without a `win2k-` class, outside `.win2k` and `[data-theme="win2k"]`.
- In forced colors, a part drawn with gradients or masks gets `forced-color-adjust: none`; the tokens are already mapped to system colors.
- Animations stop under `prefers-reduced-motion`.

## Modules

- One file per component in `src/js/`, plain JavaScript with JSDoc types, no dependencies. `bun check` checks them and `Bun.build` writes the declarations.
- A function takes elements that exist: `listbox(box, { signal })`. It adds what the markup lacks (`tabindex`, ids), and returns functions only when the page needs to act on the component. Constructors and classes are not used.
- Every function accepts `{ signal }`. Aborting it removes each listener, timer and element the call added.
- Events are `CustomEvent`s named `win2k:verb`, dispatched on the element they are about, bubbling, with data in `detail`. An event that announces something that can be stopped is cancelable. Existing verbs: `open`, `close`, `change`, `activate`, `select`, `toggle`, `move`, `resize`.
- Styles are set through the style object, so the page's policy needs no `unsafe-inline`. No `innerHTML` with data, no `eval`.
- Coordinates come from pointer events with capture. A drag ends when the button is no longer down, and Escape cancels it.
- The doc comment of an export is its text in the reference on the site. Say what it does, what markup it expects and which events it fires.

## Names are API

From the first release on, class names, custom properties, exports and event names change only in a major version. Record a removal or rename in the changelog.

## Every change

- Add or change the example in `site/examples/` and the topic in `site/topics/`. The site build fails when a class, property or export is not documented.
- Add a test: `tests/pixels.spec.ts` for lengths and colors, `tests/behavior.spec.ts` for modules, or a new file of the same kind.
- Keep within the limits in `scripts/sizes.ts`.
- Add an entry to `docs/provenance.md` with the reason and the evidence.
- Commit messages are one lowercase imperative line, with a body if the reason is not obvious.
