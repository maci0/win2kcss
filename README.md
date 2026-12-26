# win2kcss

Windows 2000 UI for the web: CSS components, optional small modules, and original icons. Zero dependencies, no build step.

[Live demo and documentation](https://maci0.github.io/win2kcss/)

![win2kcss interactive desktop with Start menu, Welcome dialog, Display Properties, and Mines](docs/screenshots/desktop.png)

## Screenshots

<details open>
<summary>Components and dialogs</summary>

![win2kcss components: Open file dialog, Explorer panes, buttons, check boxes, radios, combo box, spinner, trackbars, progress bars, property sheet, nested menus, and message box](docs/screenshots/components.png)

</details>

<details>
<summary>Documentation viewer</summary>

![win2kcss Help documentation viewer with tree navigation, live preview, and copyable markup](docs/screenshots/docs.png)

</details>

## Contents

- **Stylesheets**: `tokens`, `core`, `shell`, `controls`, `explorer`, `listview`, `dialogs`, `pickers`, `displays`, `screens`, `extras`, `cursors`, generated `native.css` (plain HTML), `win2k-core.css` (essential UI: 14.4 KB gzip), and full `win2k.css` (all sheets: 18.6 KB gzip). Optional themes: `xp.css` (Windows XP Classic) and `dark.css` (dark scheme). Every sheet ships a `.min.css`.
- **Optional modules**: zero-dependency ES modules (written in TypeScript, compiled to `.js` + `.d.ts`) for windows, desktop, resizable/auto-hiding taskbar, menus (including personalized menus), dialogs (including Details and Tip of the Day), tabs, trees, list boxes, dual-list transfer, expanding list rows, permission grids, virtualized list views, icon/thumbnail arranging, spinners, splitters, sortable/reorderable tables and toolbar bands, tooltips, balloons, What's This? help, Alt+Tab switcher, volume control, media player bar, history graphs, calendars/date fields, analog clock/time zone map, combo boxes, file/IP/shortcut-key fields, in-place renaming, toolbar overflow, disk maps, screen savers, and window cascade/tile. Import all via `win2kcss` (`index.min.js`, `auto.js`, `global.min.js`) or essentials via `win2kcss/core` (`core.min.js` 11.9 KB gzip, `auto-core.js`, `global-core.min.js` 12.0 KB gzip). Split classic scripts (`global-shell.min.js`, `global-controls.min.js`, `global-extras.min.js`) also share `window.win2k`.
- **Icons**: 174 original 32x32 SVG icons (desktop, files, folders, drives, network, printing, settings, actions, overlays).
- **Modes**: period colors/heights by default; `.win2k-accessible` (4.5:1 contrast, 24/44 px targets); `.win2k-accurate` (1999 values); `.win2k-xp` ([Windows XP Classic](https://maci0.github.io/win2kcss/docs/xp/), requires `xp.css`, documents all Win2k differences); `.win2k-dark` (requires `dark.css`). Honors `prefers-contrast`, `forced-colors`, `prefers-reduced-motion`, coarse pointers, and CSP `default-src 'self'; img-src 'self' data:` (no `unsafe-inline`).

## Install

### Plain HTML

Download the [latest release](https://github.com/maci0/win2kcss/releases/latest), place `dist/` beside your page, and link:

```html
<!doctype html>
<html lang="en" class="win2k">
<link rel="stylesheet" href="dist/css/win2k.min.css">
<script type="module" src="dist/js/auto.js"></script>

<button type="button" class="win2k-button">OK</button>
```

Without ES modules, load `dist/js/global-core.min.js` (core) or `dist/js/global.min.js` (full), or split into `global-shell.min.js`, `global-controls.min.js`, and `global-extras.min.js` for `window.win2k`. For a lighter CSS/JS baseline, link `dist/css/win2k-core.min.css` and `dist/js/auto-core.js`.

### Bundler

```sh
bun add https://github.com/maci0/win2kcss/releases/download/v0.12.1/win2kcss-0.12.1.tar.gz
```

```js
import "win2kcss/css/win2k.css"; // or "win2kcss/css/win2k-core.css"
import { menubar, messageBox } from "win2kcss"; // or "win2kcss/core"
```

## Reference

Compared against [GUIdebook: Windows 2000 Professional](https://guidebookgallery.org/screenshots/win2000pro) and [Windows Server 2003](https://guidebookgallery.org/screenshots/winserv2003web) (for `xp.css`); contains none of their assets.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and [RELEASING.md](RELEASING.md).

## License

MIT. Independent project, not affiliated with or endorsed by Microsoft. Windows is a trademark of Microsoft Corporation. Nothing in this repository is extracted or traced from Windows.
