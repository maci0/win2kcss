# win2kcss

Windows 2000 user interface for the web: CSS components, optional small modules, original icons and a Zig package. No dependencies, no build step.

[Demo and documentation](https://maci0.github.io/win2kcss/)

## What is in it

- **Stylesheets**: `tokens`, `core`, `shell`, `controls`, `explorer`, `listview`, `dialogs`, `extras`, `cursors`, a generated `native.css` for plain elements without classes, and the combined bundle `win2k.css` (~10 KB gzip).
- **Optional modules**: plain ES modules with type declarations for window dragging and sizing, desktop management, menus, dialogs, tabs, trees, list boxes, virtualized list views, desktop icon arranging, spinners, splitters, sortable tables, tooltips, balloons, Alt+Tab switcher and volume control. Also bundled as classic scripts (`global.min.js`, or split into `global-shell.min.js` and `global-controls.min.js`, under 8 KB gzip each).
- **Icons**: 44 SVG icons drawn on a 32 px grid for this project.
- **Modes**: period colors and heights by default; `.win2k-accessible` for 4.5:1 contrast and 24 px / 44 px targets; `.win2k-accurate` for exact 1999 values. Honors `prefers-contrast`, `forced-colors`, `prefers-reduced-motion` and coarse pointers. Works under `default-src 'self'; img-src 'self' data:` with no `unsafe-inline`.

## Install

### Plain HTML

Download the [latest release](https://github.com/maci0/win2kcss/releases/latest), copy `dist/` next to your page, and link the bundle:

```html
<!doctype html>
<html lang="en" class="win2k">
<link rel="stylesheet" href="dist/css/win2k.min.css">
<script type="module" src="dist/js/auto.js"></script>

<button type="button" class="win2k-button">OK</button>
```

For pages without ES modules, load `dist/js/global.min.js` (or `global-shell.min.js` and `global-controls.min.js`) and use `window.win2k`.

### Bundler

```sh
bun add https://github.com/maci0/win2kcss/releases/download/v0.1.0/win2kcss-0.1.0.tar.gz
```

```js
import "win2kcss/css/win2k.css";
import { menubar, messageBox } from "win2kcss";
```

### Zig

The release archive is a Zig package whose build needs neither Bun nor Node:

```sh
zig fetch --save https://github.com/maci0/win2kcss/releases/download/v0.1.0/win2kcss-0.1.0.tar.gz
```

```zig
const win2kcss = b.dependency("win2kcss", .{});
exe.root_module.addImport("win2kcss", win2kcss.module("win2kcss"));
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and [RELEASING.md](RELEASING.md).

## License

MIT. Independent project, not affiliated with or endorsed by Microsoft. Windows is a trademark of Microsoft Corporation. Nothing in this repository is extracted or traced from Windows.
