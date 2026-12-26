/** Disk Defragmenter. It works on made up disks. */
import { diskMap, messageBox, openDialog } from "win2kcss";
import { DISKS, FREE, move, pieces, plan, runs, usedDisk } from "./disk.js";
import { fill } from "./performance.js";

/** Milliseconds of a step, and the clusters read or moved in one. */
const STEP = 40;
const READS = 8;
const MOVES = 2;

const NAMES = ["holidays.avi", "inbox.dbx", "photos.zip", "letters.mdb", "mixtape.wav", "backup.bkf", "drivers.cab"];
/** @param {number} file */
const nameOf = (file) => {
  const copy = Math.floor(file / NAMES.length);
  return (NAMES[file % NAMES.length] ?? "").replace(".", copy ? ` (${copy + 1}).` : ".");
};
/** @param {number} megabytes */
const size = (megabytes) => (megabytes < 1000 ? `${Math.round(megabytes)} MB` : `${(megabytes / 1024).toFixed(2)} GB`);

/**
 * @typedef {object} Volume
 * @property {HTMLTableRowElement} row
 * @property {string} name
 * @property {number[]} disk
 * @property {number} cluster Megabytes of one.
 * @property {number} known Clusters read by the analysis.
 * @property {[string, number][]} found Stripes of the analysis.
 * @property {boolean} moved Whether the lower display is in use.
 * @property {number} done From 0 to 1.
 * @property {(() => boolean) | undefined} step Does some work; false when there is none left.
 * @property {(whole: boolean) => void} end
 * @property {number} timer 0 while paused.
 */

/** @param {HTMLElement} win @param {HTMLDialogElement} report */
export function defragmenter(win, report) {
  const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));
  const map = (/** @type {string} */ id) => /** @type {SVGSVGElement} */ (document.querySelector(`svg#${id}`));
  const [before, after] = [map("defrag-before"), map("defrag-after")];
  const pauseBtn = $("defrag-pause");
  const buttons = [$("defrag-analyze"), $("defrag-start"), pauseBtn, $("defrag-stop"), $("defrag-view")];
  const freeOf = (/** @type {number[]} */ disk) => disk.filter((file) => file === FREE).length;

  /** @type {Volume[]} */
  const volumes = [...win.querySelectorAll("tbody > tr")].flatMap((row, i) => {
    const given = DISKS[i];
    if (!given || !(row instanceof HTMLTableRowElement)) return [];
    const disk = usedDisk(given);
    const cluster = given.megabytes / disk.length;
    const free = freeOf(disk);
    const label = row.querySelector(".win2k-listview-label");
    if (label) label.textContent = given.name;
    [size(given.megabytes), size(free * cluster), `${Math.round((free / disk.length) * 100)} %`].forEach((text, n) => {
      const cell = row.cells[3 + n];
      if (cell) cell.textContent = text;
    });
    const idle = { known: 0, found: [], moved: false, done: 0, step: undefined, end: () => {}, timer: 0 };
    return [{ row, name: given.name, disk, cluster, ...idle }];
  });
  let shown = /** @type {Volume} */ (volumes[0]);

  const show = () => {
    const { disk, known, found, moved, done, step, timer } = shown;
    diskMap(before, found);
    diskMap(after, moved ? runs(disk) : []);
    const busy = step !== undefined;
    const off = [busy, busy, !busy, !busy, busy || known < disk.length];
    buttons.forEach((button, i) => {
      button.setAttribute("aria-disabled", String(off[i])); // `disabled` would drop the focus
    });
    pauseBtn.textContent = busy && !timer ? "Resume" : "Pause";
    $("defrag-percent").textContent = busy ? `${Math.floor(done * 100)}%` : "";
  };
  /** @param {Volume} volume @param {string} state */
  const say = (volume, state) => {
    const cell = volume.row.cells[1];
    if (cell) cell.textContent = state;
    $("defrag-status").textContent = `${volume.name} ${state}`;
    show();
  };

  /** @param {Volume} volume */
  const run = (volume) => {
    volume.timer = window.setInterval(() => {
      if (!volume.step?.()) volume.end(true);
      else if (volume === shown) show();
    }, STEP);
  };
  /** @param {Volume} volume */
  const rest = (volume) => {
    clearInterval(volume.timer);
    volume.timer = 0;
  };
  /**
   * Repeats `step` until nothing is left.
   * @param {Volume} volume @param {string} state @param {() => boolean} step
   * @returns {Promise<boolean>} false when stopped before that.
   */
  const work = (volume, state, step) =>
    new Promise((resolve) => {
      volume.step = step;
      volume.done = 0;
      volume.end = (whole) => {
        rest(volume);
        volume.step = undefined;
        resolve(whole);
      };
      run(volume);
      say(volume, state);
    });

  /** @param {Volume} volume */
  const analyze = async (volume) => {
    const { disk } = volume;
    volume.known = 0;
    volume.moved = false;
    const whole = await work(volume, "Analyzing...", () => {
      volume.known = Math.min(volume.known + READS, disk.length);
      volume.found = runs(disk, volume.known);
      volume.done = volume.known / disk.length;
      return volume.known < disk.length;
    });
    say(volume, whole ? "Analyzed" : "Stopped");
    return whole;
  };

  /** @param {Volume} volume */
  const defragment = async (volume) => {
    const { disk } = volume;
    if (volume.known < disk.length && !(await analyze(volume))) return;
    const goal = plan(disk);
    const left = () => goal.filter((file, i) => file !== FREE && file !== disk[i]).length;
    const all = left();
    volume.moved = true;
    const whole = await work(volume, "Defragmenting...", () => {
      let more = true;
      for (let i = 0; more && i < MOVES; i++) more = move(disk, goal);
      volume.done = all ? 1 - left() / all : 1;
      return more;
    });
    say(volume, whole ? "Defragmented" : "Stopped");
    if (whole) await tell(volume, "Defragmentation", "", ["View Report", "Close"]);
  };

  /** @param {Volume} volume */
  const broken = ({ disk }) => [...pieces(disk)].filter(([, count]) => count > 1);

  /** @param {Volume} volume @param {string} what @param {string} advice @param {string[]} answers */
  const tell = async (volume, what, advice, answers) => {
    const text = `${what} is complete for: ${volume.name}${advice}`;
    const answer = await messageBox({ title: `${what} Complete`, text, icon: "info", buttons: answers });
    if (answer === "View Report") await view(volume);
    if (answer === "Defragment") await defragment(volume);
  };

  /** @param {Volume} volume */
  const view = async (volume) => {
    const { name, disk, cluster, moved } = volume;
    const files = pieces(disk);
    const free = freeOf(disk);
    const all = [...files.values()].reduce((sum, count) => sum + count, 0);
    $("report-title").textContent = `${moved ? "Defragmentation" : "Analysis"} Report`;
    fill($("report-volume"), [
      ["Volume", name],
      ["Volume size", size(disk.length * cluster)],
      ["Used space", size((disk.length - free) * cluster)],
      ["Free space", size(free * cluster)],
      ["Fragmented files", `${broken(volume).length} of ${files.size}`],
      ["Average fragments per file", (all / files.size).toFixed(2)],
    ]);
    $("report-files")
      .querySelector("tbody")
      ?.replaceChildren(
        ...broken(volume)
          .sort(([, a], [, b]) => b - a)
          .map(([file, count]) => {
            const row = document.createElement("tr");
            const clusters = disk.filter((other) => other === file).length;
            for (const text of [count, size(clusters * cluster), nameOf(file)])
              row.insertCell().textContent = String(text);
            return row;
          }),
      );
    await openDialog(report);
  };

  const actions = [
    async () => {
      const volume = shown;
      if (!(await analyze(volume))) return;
      const need = broken(volume).length > pieces(volume.disk).size / 10;
      const advice = `\n\nYou ${need ? "should" : "do not need to"} defragment this volume.`;
      const answers = ["View Report", "Defragment", "Close"];
      await tell(volume, "Analysis", advice, answers);
    },
    () => defragment(shown),
    () => {
      shown.timer ? rest(shown) : run(shown);
      say(shown, shown.timer ? (shown.moved ? "Defragmenting..." : "Analyzing...") : "Paused");
    },
    () => shown.end(false),
    () => view(shown),
  ];
  buttons.forEach((button, i) => {
    button.addEventListener("click", () => button.getAttribute("aria-disabled") !== "true" && actions[i]?.());
  });
  $("defrag-volumes").addEventListener("win2k:change", (event) => {
    const [row] = /** @type {CustomEvent<{ items: HTMLElement[] }>} */ (event).detail.items;
    shown = volumes.find((volume) => volume.row === row) ?? shown;
    show();
  });
  win.addEventListener("win2k:close", () => {
    for (const volume of volumes) volume.end(false);
  });
  show();
}
