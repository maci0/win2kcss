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

- **Stylesheets**: `tokens`, `core`, `shell`, `controls`, `explorer`, `listview`, `dialogs`, `pickers`, `displays`, `screens`, `extras`, `cursors`, generated `native.css` (plain HTML without classes), and combined `win2k.css`. `xp.css` adds the Windows XP Classic look on top, `dark.css` a dark color scheme. Each has a minified `.min.css`; `win2k.min.css` is 89 KB, 16.5 KB gzipped.
- **Optional modules**: zero-dependency ES modules (with `.d.ts`) for windows, desktop, menus, dialogs, tabs, trees, list boxes, virtualized list views, icon arranging, spinners, splitters, sortable tables, tooltips, balloons, Alt+Tab switcher, volume control, history graphs, calendars and date fields, combo boxes, file, IP address and shortcut key fields, renaming, toolbar overflow, disk maps, and cascading or tiling windows. Classic scripts share `window.win2k`: `global.min.js`, or `global-shell.min.js` + `global-controls.min.js` + `global-extras.min.js` (<9.1 KB gzip each).
- **Icons**: 174 original 32x32 SVG icons: desktop, files, folders, drives, network, printing, settings, actions and overlays.
- **Modes**: period colors/heights by default; `.win2k-accessible` (4.5:1 contrast, 24/44 px targets); `.win2k-accurate` (1999 values); `.win2k-xp` ([Windows XP with the Windows Classic theme](https://maci0.github.io/win2kcss/docs/xp/), needs `xp.css`; the page lists every difference from Windows 2000); `.win2k-dark` (needs `dark.css`). Honors `prefers-contrast`, `forced-colors`, `prefers-reduced-motion`, coarse pointers, and CSP `default-src 'self'; img-src 'self' data:` (no `unsafe-inline`).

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

Without ES modules, load `dist/js/global.min.js` (or `global-shell.min.js`, `global-controls.min.js`, and `global-extras.min.js`, as needed) for `window.win2k`.

### Bundler

```sh
bun add https://github.com/maci0/win2kcss/releases/download/v0.11.0/win2kcss-0.11.0.tar.gz
```

```js
import "win2kcss/css/win2k.css";
import { menubar, messageBox } from "win2kcss";
```

## Reference

[GUIdebook: Windows 2000 Professional](https://guidebookgallery.org/screenshots/win2000pro) and [Windows Server 2003](https://guidebookgallery.org/screenshots/winserv2003web) (for `xp.css`) have screenshots of the original interfaces. win2kcss is compared with them, but contains none of them.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and [RELEASING.md](RELEASING.md).

## License

MIT. Independent project, not affiliated with or endorsed by Microsoft. Windows is a trademark of Microsoft Corporation. Nothing in this repository is extracted or traced from Windows.
