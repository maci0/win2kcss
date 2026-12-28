# win2kcss

Windows 2000 UI for the web: CSS components, optional small modules, and original icons. Zero dependencies, no build step.

[Live demo and documentation](https://maci0.github.io/win2kcss/)

![win2kcss interactive desktop with Start menu, Welcome dialog, Display Properties, and Mines](docs/screenshots/desktop.png)

## Screenshots

<details open>
<summary>Components and dialogs</summary>

![win2kcss components: Open file dialog, Explorer panes, buttons, check boxes, switches, radios, combo box, spinner, trackbars, progress bars, property sheet, nested menus, and sign-in dialog](docs/screenshots/components.png)

</details>

<details>
<summary>Documentation viewer</summary>

![win2kcss Help documentation viewer with tree navigation, live preview, and copyable markup](docs/screenshots/docs.png)

</details>

## Contents

- **Stylesheets**: `tokens`, `core`, `shell`, `controls`, `explorer`, `listview`, `dialogs`, `pickers`, `displays`, `screens`, `extras`, `cursors`, generated `native.css` (plain HTML), `win2k-core.css` (essential UI, 17.4 KB gzip), `win2k.css` (full bundle, 23.9 KB gzip), and optional themes `xp.css` (Windows XP Classic) and `dark.css` (dark scheme). All ship `.min.css`.
- **Optional modules**: zero-dependency TypeScript-compiled ES modules (`.js` + `.d.ts`) for windows, desktop, resizable/auto-hiding taskbar, menus (including personalized menus), dialogs (Details, Tip of the Day), tabs, trees, list boxes, dual-list transfer, expanding rows, permission grids, virtualized list views, icon/thumbnail arranging, spinners, splitters, sortable/reorderable tables and toolbar bands, tooltips, balloons, What's This? help, Alt+Tab switcher, volume control, media bar, history graphs, calendars/date fields, analog clock/time zone map, combo boxes, file/IP/shortcut-key fields, in-place renaming, toolbar overflow, disk maps, screen savers, and cascade/tile. Bundles: full `win2kcss` (`index.min.js`, `auto.js`, `global.min.js`), core `win2kcss/core` (`core.min.js` 12.8 KB gzip, `auto-core.js`, `global-core.min.js` 12.9 KB gzip), and split classic scripts (`global-shell.min.js`, `global-controls.min.js`, `global-extras.min.js`) sharing `window.win2k`.
- **Icons**: 363 original 32x32 SVG icons (desktop, files, folders, drives, network, printing, home appliances, smart home, settings, actions, text formatting, sign-in providers, AI assistants, overlays), with a separate drawing for 16x16.
- **Modes**: period colors/heights by default; `.win2k-accessible` (4.5:1 contrast, 24/44 px targets); `.win2k-accurate` (1999 values); `.win2k-xp` ([Windows XP Classic](https://maci0.github.io/win2kcss/docs/xp/), needs `xp.css`); `.win2k-dark` (needs `dark.css`). Honors `prefers-contrast`, `forced-colors`, `prefers-reduced-motion`, coarse pointers, and CSP `default-src 'self'; img-src 'self' data:` (no `unsafe-inline`).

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

For the smaller core baseline, use `dist/css/win2k-core.min.css` and `dist/js/auto-core.js`. Without ES modules, load `global-core.min.js`, `global.min.js`, or split `global-shell`/`global-controls`/`global-extras` scripts for `window.win2k`.

### Bundler

```sh
bun add https://github.com/maci0/win2kcss/releases/download/v0.15.0/win2kcss-0.15.0.tar.gz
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
