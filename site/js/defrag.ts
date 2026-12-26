/** Disk Defragmenter over simulated disks. */
import { diskMap, messageBox, openDialog } from "win2kcss";
import { DISKS, FREE, move, pieces, plan, runs, usedDisk } from "./disk.js";
import { fill } from "./performance.js";

/** Step interval (ms) and clusters processed per step. */
const STEP = 40;
const READS = 8;
const MOVES = 2;

const NAMES = ["holidays.avi", "inbox.dbx", "photos.zip", "letters.mdb", "mixtape.wav", "backup.bkf", "drivers.cab"];
const nameOf = (file: number) => {
  const copy = Math.floor(file / NAMES.length);
  return (NAMES[file % NAMES.length] ?? "").replace(".", copy ? ` (${copy + 1}).` : ".");
};
const size = (megabytes: number) =>
  megabytes < 1000 ? `${Math.round(megabytes)} MB` : `${(megabytes / 1024).toFixed(2)} GB`;

export interface Volume {
  row: HTMLTableRowElement;
  name: string;
  disk: number[];
  /** Megabytes of one. */
  cluster: number;
  /** Clusters read by the analysis. */
  known: number;
  /** Stripes of the analysis. */
  found: [string, number][];
  /** Whether the lower display is in use. */
  moved: boolean;
  /** From 0 to 1. */
  done: number;
  /** Does some work; false when there is none left. */
  step: (() => boolean) | undefined;
  end: (whole: boolean) => void;
  /** 0 while paused. */
  timer: number;
}

export function defragmenter(win: HTMLElement, report: HTMLDialogElement) {
  const $ = (id: string) => document.getElementById(id) as HTMLElement;
  const map = (id: string) => document.querySelector(`svg#${id}`) as SVGSVGElement;
  const [before, after] = [map("defrag-before"), map("defrag-after")];
  const pauseBtn = $("defrag-pause");
  const buttons = [$("defrag-analyze"), $("defrag-start"), pauseBtn, $("defrag-stop"), $("defrag-view")];
  const freeOf = (disk: number[]) => disk.filter((file) => file === FREE).length;

  const volumes: Volume[] = [...win.querySelectorAll("tbody > tr")].flatMap((row, i) => {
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
  let shown = volumes[0] as Volume;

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
  const say = (volume: Volume, state: string) => {
    const cell = volume.row.cells[1];
    if (cell) cell.textContent = state;
    $("defrag-status").textContent = `${volume.name} ${state}`;
    show();
  };

  const run = (volume: Volume) => {
    volume.timer = window.setInterval(() => {
      if (!volume.step?.()) volume.end(true);
      else if (volume === shown) show();
    }, STEP);
  };
  const rest = (volume: Volume) => {
    clearInterval(volume.timer);
    volume.timer = 0;
  };
  /**
   * Repeats `step` until nothing is left.
   * @returns false when stopped before that.
   */
  const work = (volume: Volume, state: string, step: () => boolean): Promise<boolean> =>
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

  const analyze = async (volume: Volume) => {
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

  const defragment = async (volume: Volume) => {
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

  const broken = ({ disk }: Volume) => [...pieces(disk)].filter(([, count]) => count > 1);

  const tell = async (volume: Volume, what: string, advice: string, answers: string[]) => {
    const text = `${what} is complete for: ${volume.name}${advice}`;
    const answer = await messageBox({ title: `${what} Complete`, text, icon: "info", buttons: answers });
    if (answer === "View Report") await view(volume);
    if (answer === "Defragment") await defragment(volume);
  };

  const view = async (volume: Volume) => {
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
    if (report.open) report.close();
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
    const [row] = (event as CustomEvent<{ items: HTMLElement[] }>).detail.items;
    shown = volumes.find((volume) => volume.row === row) ?? shown;
    show();
  });
  win.addEventListener("win2k:close", () => {
    for (const volume of volumes) volume.end(false);
  });
  show();
}
