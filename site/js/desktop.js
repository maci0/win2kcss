/** The programs of the demo desktop. Windows, menus and lists come from the library. */
import { clamp, desktop, enhance, isMaximized, messageBox, openDialog, toggleMaximize } from "win2kcss";
import { mines } from "./mines.js";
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

/* ===== Windows ===== */

// The desktop is started here, to keep its window functions. enhance() does the rest.
const shell = desktop(area, { tasks: $(".win2k-tasks"), outline: () => load().outline === true });
area.classList.remove("win2k-desktop");
enhance();
area.classList.add("win2k-desktop");

const small = matchMedia("(width < 600px)");

/** @param {string} name */
function open(name) {
  const win = $(`#${name}`);
  const first = win.hidden;
  const placed = win.style.left !== "";
  shell.open(win);
  if (!placed) {
    // The place in the stylesheet is partly outside a small area.
    win.style.left = `${Math.max(4, Math.min(win.offsetLeft, area.clientWidth - win.offsetWidth - 4))}px`;
    win.style.top = `${Math.max(4, Math.min(win.offsetTop, area.clientHeight - win.offsetHeight - 4))}px`;
  }
  if (first && small.matches && win.querySelector(".win2k-maximize") && !isMaximized(win)) toggleMaximize(win, true);
}

document.addEventListener("click", (event) => {
  const opener = event.target instanceof Element ? event.target.closest("[data-open]") : null;
  if (!(opener instanceof HTMLElement) || opener.matches(".win2k-icon")) return;
  event.preventDefault();
  open(opener.dataset.open ?? "");
});
area.addEventListener("win2k:activate", (event) => {
  const icon = event.target instanceof Element ? event.target.closest(".win2k-icon[data-open]") : null;
  if (icon instanceof HTMLElement) open(icon.dataset.open ?? "");
});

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

const show = find("#show-welcome", HTMLInputElement);
show.checked = settings.welcome !== false;
show.addEventListener("change", () => save({ ...load(), welcome: show.checked }));
onClick("#welcome-close", () => shell.close($("#welcome")));
if (show.checked) shell.open($("#welcome"));
else shell.close($("#welcome"));
root.classList.remove("no-welcome");

/* ===== Notepad ===== */

const text = find("#notepad-text", HTMLTextAreaElement);
const file = text.value;
const notepadTitle = $("#notepad-title");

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
  exit: () => shell.close($("#notepad")),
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
      icon: new URL("../dist/icons/notepad.svg", import.meta.url).href,
    }),
};
$("#notepad").addEventListener("win2k:select", (event) => {
  if (event.target instanceof HTMLElement) notepad[event.target.dataset.do ?? ""]?.();
});
text.addEventListener("keydown", (event) => {
  if (event.key !== "F5") return;
  event.preventDefault();
  insertDate();
});
$("#notepad").addEventListener("win2k:open", () => text.focus());

/* ===== Components ===== */

const list = $("#components-list");
const status = $("#components-status");

/** @param {string} section */
function showSection(section) {
  for (const body of list.querySelectorAll("tbody")) {
    const shown = section === "" || body.dataset.section === section;
    body.hidden = !shown;
    // The list looks at rows, so hide those as well.
    for (const row of body.rows) row.hidden = !shown;
  }
  const count = list.querySelectorAll("tbody:not([hidden]) > tr").length;
  status.textContent = `${count} object(s)`;
}
$("#components-tree").addEventListener("win2k:change", (event) => {
  const item = $("#components-tree").querySelector('[aria-selected="true"]');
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
onClick("#components-folders", () => {
  const wide = $(".explorer").classList.toggle("wide");
  $("#components-folders").setAttribute("aria-pressed", String(!wide));
});

/* ===== Display Properties ===== */

const scheme = find("#scheme", HTMLSelectElement);
const look = find("#look", HTMLSelectElement);
const css = find("#scheme-css", HTMLTextAreaElement);
const pickers = /** @type {HTMLInputElement[]} */ ([...document.querySelectorAll("[data-seed]")]);
const standard = /** @type {import("./schemes.js").Seeds} */ (schemes.Standard);
const contrast = find("#effect-contrast", HTMLInputElement);
const drag = find("#effect-drag", HTMLInputElement);
const fade = find("#effect-fade", HTMLInputElement);

let seeds = { ...standard, ...settings.seeds };

/** Shows the chosen colors everywhere. */
function paint() {
  const colors = derive(seeds);
  for (const name of [...root.style])
    if (/^--sys-|^--win2k-disabled$|^color-scheme$/.test(name)) root.style.removeProperty(name);
  for (const [name, value] of Object.entries(colors)) root.style.setProperty(name, value);
  root.classList.toggle("win2k-accessible", contrast.checked);
  root.classList.toggle("win2k-xp", look.value === "xp");
  if (fade.checked) root.style.removeProperty("--win2k-title-fade");
  else root.style.setProperty("--win2k-title-fade", "0%");
  const same = Object.entries(schemes).find(([, other]) => pack(other) === pack(seeds));
  custom.hidden = Boolean(same);
  scheme.value = same?.[0] ?? "Custom";
  for (const input of pickers)
    input.value = seeds[/** @type {keyof import("./schemes.js").Seeds} */ (input.dataset.seed)];
  const flat = fade.checked ? {} : { "--win2k-title-fade": "0%" };
  const lines = Object.entries({ ...colors, ...flat }).map(([name, value]) => `  ${name}: ${value};\n`);
  const note = look.value === "xp" ? '/* Link xp.css too, and use <html class="win2k win2k-xp">. */\n' : "";
  css.value = note + (lines.length ? `:root {\n${lines.join("")}}\n` : "/* The standard scheme needs no CSS. */\n");
  return colors;
}
function change() {
  save({
    ...load(),
    seeds,
    accessible: contrast.checked,
    outline: !drag.checked,
    flat: !fade.checked,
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
contrast.checked = settings.accessible === true;
drag.checked = settings.outline !== true;
fade.checked = settings.flat !== true;
look.value = settings.xp === true ? "xp" : "2000";
for (const input of [contrast, drag, fade, look]) input.addEventListener("change", change);
onClick("#display-ok", () => shell.close($("#display")));
onClick("#display-reset", () => {
  seeds = standard;
  look.value = "2000";
  contrast.checked = false;
  drag.checked = true;
  fade.checked = true;
  change();
});
onClick("#copy-css", () => copy(css.value, "The CSS"));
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
const end = find("#end-task", HTMLButtonElement);
const links = /** @type {HTMLLinkElement[]} */ ([...document.querySelectorAll("link[data-size]")]);
/** Seconds a stylesheet stays away. */
const PAUSE = 4;

/** @type {Map<HTMLTableRowElement, HTMLLinkElement>} */
const tasks = new Map();
for (const link of links) {
  const row = find("#tasks-list tbody", HTMLTableSectionElement).insertRow();
  row.insertCell().textContent = new URL(link.href).pathname.split("/").at(-1) ?? "";
  row.insertCell().textContent = link.dataset.size ?? "";
  row.insertCell().textContent = "Running";
  tasks.set(row, link);
}
const running = () => links.filter((link) => !link.disabled).length;
const count = () => {
  $("#tasks-status").textContent = `Stylesheets: ${running()}`;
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

/* ===== Mines, Trash ===== */

mines({
  field: $("#mines-field"),
  left: $("#mines-left"),
  time: $("#mines-time"),
  again: $("#mines-new"),
  status: $("#mines-status"),
});

onClick("#empty-trash", async () => {
  const rows = [...$("#trash-list").querySelectorAll("tbody > tr")];
  if (!rows.length) return;
  const answer = await messageBox({
    title: "Confirm Multiple File Delete",
    text: `Delete these ${rows.length} items? Nobody will miss them.`,
    icon: "warning",
    buttons: ["Yes", "No"],
  });
  if (answer !== "Yes") return;
  for (const row of rows) row.remove();
  $("#trash-status").textContent = "0 object(s)";
  find("#empty-trash", HTMLButtonElement).disabled = true;
  find("#trash-icon", HTMLImageElement).src = "dist/icons/trash.svg";
});

/* ===== Run ===== */

/** Names besides the ids of the windows. @type {Record<string, string>} */
const aliases = { explorer: "components", taskmgr: "tasks", winmine: "mines", control: "display", desk: "display" };
const topics = new Map(
  [...list.querySelectorAll("a")].map((link) => [new URL(link.href).pathname.split("/").at(-2) ?? "", link.href]),
);
const programs = shell.windows().map((win) => win.id);
$("#run-names").append(...[...programs, ...topics.keys()].map((name) => new Option(name)));

async function run() {
  const input = find("#run-name", HTMLInputElement);
  input.select();
  if (!(await openDialog(find("#run", HTMLDialogElement)))) return;
  const typed = input.value.trim();
  const name = typed.toLowerCase().replace(/\.(exe|cpl|msc)$/, "");
  const program = aliases[name] ?? name;
  const topic = topics.get(name);
  if (programs.includes(program)) open(program);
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
/** @param {boolean} down */
function setPowerOff(down) {
  area.inert = down;
  $(".win2k-taskbar").inert = down;
  off.hidden = !down;
  (down ? off : $("#start")).focus();
}
onClick("#start-shutdown", async () => {
  if (!(await openDialog(find("#shutdown", HTMLDialogElement)))) return;
  const what = find("#shutdown-what", HTMLSelectElement).value;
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
