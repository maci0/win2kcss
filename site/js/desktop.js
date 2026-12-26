/** The programs of the demo desktop. Windows, menus and lists come from the library. */
import {
  cascade,
  clamp,
  contextMenu,
  createMenu,
  desktop,
  enhance,
  isMaximized,
  messageBox,
  openDialog,
  renamable,
  tile,
  toggleMaximize,
} from "win2kcss";
import { defragmenter } from "./defrag.js";
import { mines } from "./mines.js";
import { performancePage } from "./performance.js";
import { derive, pack, schemes, unpack } from "./schemes.js";
import { load, save } from "./settings.js";

/** @template {HTMLElement} T @param {string} selector @param {new () => T} type @returns {T} */
function find(selector, type) {
  const el = document.querySelector(selector);
  if (!(el instanceof type)) throw new Error(`no ${selector}`);
  return el;
}
/** @param {string} selector */
const $ = (selector) => find(selector, HTMLElement);
/** @param {string} selector @param {(event: Event) => void} run */
const onClick = (selector, run) => $(selector).addEventListener("click", run);

const root = document.documentElement;
const settings = load();
const area = $("#desktop");
const taskbar = $(".win2k-taskbar");
const startBtn = $("#start");

/* ===== Windows ===== */

// The desktop is started here, to keep its window functions. enhance() does the rest.
const shell = desktop(area, { tasks: $(".win2k-tasks"), outline: () => load().outline === true });
area.classList.remove("win2k-desktop");
enhance();
area.classList.add("win2k-desktop");

const small = matchMedia("(width < 600px)");
/** @type {Map<string, HTMLElement>} */
const windowsById = new Map();
/** @type {WeakSet<HTMLElement>} */
const maximizable = new WeakSet();
/** @type {WeakSet<HTMLElement>} */
const placed = new WeakSet();
for (const win of /** @type {NodeListOf<HTMLElement>} */ (area.querySelectorAll(":scope > .win2k-window"))) {
  if (win.id) windowsById.set(win.id, win);
  if (win.querySelector(".win2k-maximize")) maximizable.add(win);
}

let areaW = area.clientWidth;
let areaH = area.clientHeight;
new ResizeObserver(() => {
  areaW = area.clientWidth;
  areaH = area.clientHeight;
}).observe(area);

/** @param {string} name */
function open(name) {
  const win = windowsById.get(name) ?? $(`#${name}`);
  const first = win.hidden;
  const fresh = !placed.has(win) && win.style.left === "";
  placed.add(win);
  shell.open(win);
  if (fresh) {
    // The place in the stylesheet is partly outside a small area.
    win.style.left = `${Math.max(4, Math.min(win.offsetLeft, areaW - win.offsetWidth - 4))}px`;
    win.style.top = `${Math.max(4, Math.min(win.offsetTop, areaH - win.offsetHeight - 4))}px`;
  }
  if (first && small.matches && maximizable.has(win) && !isMaximized(win)) toggleMaximize(win, true);
}

document.addEventListener("click", (event) => {
  const opener = event.target instanceof Element ? event.target.closest("[data-open]") : null;
  if (!(opener instanceof HTMLElement) || opener.classList.contains("win2k-icon")) return;
  event.preventDefault();
  open(opener.dataset.open ?? "");
});
area.addEventListener("win2k:activate", (event) => {
  const icon = event.target instanceof Element ? event.target.closest(".win2k-icon[data-open]") : null;
  if (icon instanceof HTMLElement) open(icon.dataset.open ?? "");
});

renamable($("#desktop > .win2k-icons"), { allow: (icon) => icon.dataset.open !== "trash" });

/* ===== Taskbar ===== */

const showing = () => shell.windows().filter((win) => !win.hidden);
const taskbarMenu = createMenu([
  { label: "&Adjust Date/Time", action: () => open("date") },
  "-",
  { label: "Ca&scade Windows", action: () => cascade(showing()) },
  { label: "Tile Windows &Horizontally", action: () => tile(showing()) },
  { label: "Tile Windows V&ertically", action: () => tile(showing(), "vertical") },
  "-",
  { label: "&Minimize All Windows", action: () => showing().forEach(shell.minimize) },
  "-",
  { label: "Task Mana&ger...", action: () => open("tasks") },
]);
taskbarMenu.setAttribute("aria-label", "Taskbar");
contextMenu([startBtn, $(".win2k-tasks"), $(".win2k-tray")], taskbarMenu);

$("#clock").addEventListener("dblclick", () => open("date"));
onClick("#date-close", () => shell.close($("#date")));
$("#time-zone").textContent =
  new Intl.DateTimeFormat([], { timeZoneName: "long" }).formatToParts().find((part) => part.type === "timeZoneName")
    ?.value ?? "";

/** Copies, or says why not. @param {string} text @param {string} what */
async function copy(text, what) {
  try {
    await navigator.clipboard.writeText(text);
    await messageBox({ title: "Copy", text: `${what} is on the clipboard.`, icon: "info" });
  } catch {
    await messageBox({ title: "Copy", text: "The browser did not allow access to the clipboard.", icon: "error" });
  }
}

/* ===== Welcome ===== */

const welcomeWin = $("#welcome");
const show = find("#show-welcome", HTMLInputElement);
show.checked = settings.welcome !== false;
show.addEventListener("change", () => save({ ...load(), welcome: show.checked }));
onClick("#welcome-close", () => shell.close(welcomeWin));
if (show.checked) shell.open(welcomeWin);
else shell.close(welcomeWin);
root.classList.remove("no-welcome");

/* ===== Notepad ===== */

const notepadWin = $("#notepad");
const text = find("#notepad-text", HTMLTextAreaElement);
const file = text.value;
const notepadTitle = $("#notepad-title");
const notepadIconUrl = new URL("../dist/icons/notepad.svg", import.meta.url).href;

/** @param {string} name @param {string} content */
function edit(name, content) {
  text.value = content;
  text.setAttribute("aria-label", name);
  notepadTitle.textContent = `${name} - Notepad`;
}
function insertDate() {
  text.setRangeText(new Date().toLocaleString(), text.selectionStart, text.selectionEnd, "end");
  text.focus();
}
/** @type {Record<string, () => unknown>} */
const notepad = {
  new: () => edit("Untitled", ""),
  reopen: () => edit("install.txt", file),
  save: () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text.value], { type: "text/plain" }));
    link.download = "install.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  },
  exit: () => shell.close(notepadWin),
  copy: () => copy(text.value, "The text"),
  select: () => {
    text.focus();
    text.select();
  },
  date: insertDate,
  wrap: () => text.classList.toggle("nowrap"),
  about: () =>
    messageBox({
      title: "About Notepad",
      text: "Notepad for win2kcss\nA textarea with a menu bar.",
      icon: notepadIconUrl,
    }),
};
notepadWin.addEventListener("win2k:select", (event) => {
  if (event.target instanceof HTMLElement) notepad[event.target.dataset.do ?? ""]?.();
});
text.addEventListener("keydown", (event) => {
  if (event.key !== "F5") return;
  event.preventDefault();
  insertDate();
});
notepadWin.addEventListener("win2k:open", () => text.focus());

/* ===== Components ===== */

const list = $("#components-list");
const status = $("#components-status");
const componentsTree = $("#components-tree");
const explorer = $(".explorer");
const foldersBtn = $("#components-folders");
const bodies = [...list.querySelectorAll("tbody")];
let currentSection = "\0";

/** @param {string} section */
function showSection(section) {
  if (section === currentSection) return;
  currentSection = section;
  let total = 0;
  for (const body of bodies) {
    const shown = section === "" || body.dataset.section === section;
    if (body.hidden === shown) {
      body.hidden = !shown;
      // The list looks at rows, so hide those as well.
      for (const row of body.rows) row.hidden = !shown;
    }
    if (shown) total += body.rows.length;
  }
  status.textContent = `${total} object(s)`;
}
componentsTree.addEventListener("win2k:change", (event) => {
  const item = componentsTree.querySelector('[aria-selected="true"]');
  if (event.target instanceof Element && item instanceof HTMLElement) showSection(item.dataset.section ?? "");
});
showSection("Components");

const openTopic = () => list.querySelector('tr[aria-selected="true"]:not([hidden]) a');
/** @param {Element | null} link */
const follow = (link) => {
  if (link instanceof HTMLElement) link.click();
};
list.addEventListener("win2k:activate", () => follow(openTopic()));
list.addEventListener("win2k:change", () => {
  const link = openTopic();
  if (link) status.textContent = `1 object(s) selected: ${link.textContent}`;
});
onClick("#components-open", () => follow(openTopic() ?? list.querySelector("tr:not([hidden]) a")));
foldersBtn.addEventListener("click", () => {
  const wide = explorer.classList.toggle("wide");
  foldersBtn.setAttribute("aria-pressed", String(!wide));
});

/* ===== Display Properties ===== */

const displayWin = $("#display");
const scheme = find("#scheme", HTMLSelectElement);
const look = find("#look", HTMLSelectElement);
const css = find("#scheme-css", HTMLTextAreaElement);
const cssPage = $("#display-css");
const pickers = /** @type {HTMLInputElement[]} */ ([...document.querySelectorAll("[data-seed]")]);
const standard = /** @type {import("./schemes.js").Seeds} */ (schemes.Standard);
const contrast = find("#effect-contrast", HTMLInputElement);
const drag = find("#effect-drag", HTMLInputElement);
const fade = find("#effect-fade", HTMLInputElement);
const slide = find("#effect-slide", HTMLInputElement);
const packedSchemes = new Map(Object.entries(schemes).map(([name, s]) => [pack(s), name]));

let seeds = { ...standard, ...settings.seeds };
/** @type {Map<string, string>} */
const applied = new Map();
for (const name of [...root.style]) {
  if (/^--sys-|^--win2k-disabled$|^color-scheme$/.test(name)) applied.set(name, root.style.getPropertyValue(name));
}
/** @type {Record<string, string>} */
let lastColors = {};
let cssDirty = true;

function syncCssText() {
  if (!cssDirty) return;
  cssDirty = false;
  const flat = fade.checked ? {} : { "--win2k-title-fade": "0%" };
  const lines = Object.entries({ ...lastColors, ...flat }).map(([name, value]) => `  ${name}: ${value};\n`);
  const note = look.value === "xp" ? '/* Link xp.css too, and use <html class="win2k win2k-xp">. */\n' : "";
  css.value = note + (lines.length ? `:root {\n${lines.join("")}}\n` : "/* The standard scheme needs no CSS. */\n");
}

/** Shows the chosen colors everywhere. */
function paint() {
  const colors = derive(seeds);
  for (const [name] of applied) {
    if (!(name in colors)) {
      root.style.removeProperty(name);
      applied.delete(name);
    }
  }
  for (const [name, value] of Object.entries(colors)) {
    if (applied.get(name) !== value) {
      root.style.setProperty(name, value);
      applied.set(name, value);
    }
  }
  root.classList.toggle("win2k-accessible", contrast.checked);
  root.classList.toggle("win2k-xp", look.value === "xp");
  if (fade.checked) root.style.removeProperty("--win2k-title-fade");
  else root.style.setProperty("--win2k-title-fade", "0%");
  if (slide.checked) root.style.removeProperty("--win2k-menu-slide");
  else root.style.setProperty("--win2k-menu-slide", "0s");
  const same = packedSchemes.get(pack(seeds));
  custom.hidden = same !== undefined;
  scheme.value = same ?? "Custom";
  for (const input of pickers) {
    const val = seeds[/** @type {keyof import("./schemes.js").Seeds} */ (input.dataset.seed)];
    if (input.value !== val) input.value = val;
  }
  lastColors = colors;
  cssDirty = true;
  if (!cssPage.hidden) syncCssText();
  return colors;
}
function change() {
  save({
    ...load(),
    seeds,
    accessible: contrast.checked,
    outline: !drag.checked,
    flat: !fade.checked,
    still: !slide.checked,
    xp: look.value === "xp",
    colors: paint(),
  });
}

const custom = new Option("Custom");
custom.disabled = true;
scheme.append(...Object.keys(schemes).map((name) => new Option(name)), custom);
scheme.addEventListener("change", () => {
  seeds = schemes[scheme.value] ?? seeds;
  change();
});
for (const input of pickers) {
  input.addEventListener("input", () => {
    seeds = { ...seeds, [input.dataset.seed ?? ""]: input.value };
    change();
  });
}
displayWin.addEventListener("win2k:change", () => {
  if (!cssPage.hidden) syncCssText();
});
contrast.checked = settings.accessible === true;
drag.checked = settings.outline !== true;
fade.checked = settings.flat !== true;
slide.checked = settings.still !== true;
look.value = settings.xp === true ? "xp" : "2000";
for (const input of [contrast, drag, fade, slide, look]) input.addEventListener("change", change);
onClick("#display-ok", () => shell.close(displayWin));
onClick("#display-reset", () => {
  seeds = standard;
  look.value = "2000";
  contrast.checked = false;
  drag.checked = true;
  fade.checked = true;
  slide.checked = true;
  change();
});
onClick("#copy-css", () => {
  syncCssText();
  return copy(css.value, "The CSS");
});
onClick("#copy-link", () => {
  const url = new URL(location.href);
  url.hash = `scheme=${pack(seeds)}`;
  return copy(url.href, "The link");
});

const shared = unpack(location.hash.match(/^#scheme=([\da-f-]+)$/i)?.[1] ?? "");
if (shared) seeds = shared;
paint();
if (shared) open("display");

/* ===== Task Manager ===== */

const taskList = $("#tasks-list");
const tasksBody = find("#tasks-list tbody", HTMLTableSectionElement);
const tasksStatus = $("#tasks-status");
const end = find("#end-task", HTMLButtonElement);
const links = /** @type {HTMLLinkElement[]} */ ([...document.querySelectorAll("link[data-size]")]);
/** Seconds a stylesheet stays away. */
const PAUSE = 4;

/** @type {Map<HTMLTableRowElement, HTMLLinkElement>} */
const tasks = new Map();
for (const link of links) {
  const row = tasksBody.insertRow();
  row.insertCell().textContent = new URL(link.href).pathname.split("/").at(-1) ?? "";
  row.insertCell().textContent = link.dataset.size ?? "";
  row.insertCell().textContent = "Running";
  tasks.set(row, link);
}
const running = () => links.filter((link) => !link.disabled).length;
const count = () => {
  tasksStatus.textContent = `Stylesheets: ${running()}`;
};
count();
taskList.addEventListener("win2k:change", () => {
  end.disabled = false;
});
async function endTask() {
  const row = [...tasks.keys()].find((other) => other.getAttribute("aria-selected") === "true");
  const link = row && tasks.get(row);
  if (!row || !link || link.disabled) return;
  const name = row.cells[0]?.textContent;
  const answer = await messageBox({
    title: "Task Manager Warning",
    text: `Ending ${name} makes every part it draws fall back to plain HTML. It starts again after ${PAUSE} seconds.\nEnd it?`,
    icon: "warning",
    buttons: ["Yes", "No"],
  });
  if (answer !== "Yes") return;
  link.disabled = true;
  const state = row.cells[2];
  if (state) state.textContent = "Ended";
  count();
  setTimeout(() => {
    link.disabled = false;
    if (state) state.textContent = "Running";
    count();
    for (const win of shell.windows()) clamp(win);
  }, PAUSE * 1000);
}
onClick("#end-task", endTask);
taskList.addEventListener("win2k:activate", endTask);
performancePage($("#tasks-performance"), {
  totals: $("#tasks-totals"),
  loaded: $("#tasks-loaded"),
  windows: () => shell.windows().filter((win) => !win.hidden).length,
});

/* ===== Disk Defragmenter, Mines, Trash ===== */

defragmenter($("#defrag"), find("#report", HTMLDialogElement));

mines({
  field: $("#mines-field"),
  left: $("#mines-left"),
  time: $("#mines-time"),
  again: $("#mines-new"),
  status: $("#mines-status"),
});

const trashList = $("#trash-list");
const trashStatus = $("#trash-status");
const emptyTrashBtn = find("#empty-trash", HTMLButtonElement);
const trashIcon = find("#trash-icon", HTMLImageElement);

emptyTrashBtn.addEventListener("click", async () => {
  const rows = [...trashList.querySelectorAll("tbody > tr")];
  if (!rows.length) return;
  const answer = await messageBox({
    title: "Confirm Multiple File Delete",
    text: `Delete these ${rows.length} items? Nobody will miss them.`,
    icon: "warning",
    buttons: ["Yes", "No"],
  });
  if (answer !== "Yes") return;
  for (const row of rows) row.remove();
  trashStatus.textContent = "0 object(s)";
  emptyTrashBtn.disabled = true;
  trashIcon.src = "dist/icons/trash.svg";
});

/* ===== Run ===== */

/** Names besides the ids of the windows. @type {Record<string, string>} */
const aliases = {
  explorer: "components",
  taskmgr: "tasks",
  winmine: "mines",
  control: "display",
  desk: "display",
  timedate: "date",
  dfrg: "defrag",
};
const topics = new Map(
  [...list.querySelectorAll("a")].map((link) => [new URL(link.href).pathname.split("/").at(-2) ?? "", link.href]),
);
const programs = [...windowsById.keys()];
const runInput = find("#run-name", HTMLInputElement);
const runDialog = find("#run", HTMLDialogElement);
$("#run-names").append(...[...programs, ...topics.keys()].map((name) => new Option(name)));

async function run() {
  runInput.select();
  if (!(await openDialog(runDialog))) return;
  const typed = runInput.value.trim();
  const name = typed.toLowerCase().replace(/\.(exe|cpl|msc)$/, "");
  const program = aliases[name] ?? name;
  const topic = topics.get(name);
  if (windowsById.has(program)) open(program);
  else if (topic) location.href = topic;
  else if (typed) {
    await messageBox({
      title: typed,
      text: `There is no program or help topic called "${typed}". Check the spelling, or look under Components.`,
      icon: "error",
    });
    await run();
  }
}
onClick("#start-run", run);

/* ===== Shut Down ===== */

const off = $("#off");
const shutdownDialog = find("#shutdown", HTMLDialogElement);
const shutdownWhat = find("#shutdown-what", HTMLSelectElement);
/** @param {boolean} down */
function setPowerOff(down) {
  area.inert = down;
  taskbar.inert = down;
  off.hidden = !down;
  (down ? off : startBtn).focus();
}
onClick("#start-shutdown", async () => {
  if (!(await openDialog(shutdownDialog))) return;
  const what = shutdownWhat.value;
  if (what === "reset") {
    try {
      localStorage.removeItem("win2kcss");
    } catch {
      // Then nothing was kept either.
    }
  }
  if (what !== "off") {
    location.hash = "";
    location.reload();
    return;
  }
  setPowerOff(true);
});
off.addEventListener("click", () => setPowerOff(false));
