/** Disks that exist only in the demo, for its Disk Defragmenter. A disk is a list of clusters. */

/** What a cluster holds. Larger numbers are files. */
export const FREE = 0;
export const SYSTEM = 1;

/** Numbers that are the same on every visit. @param {number} seed */
const random = (seed) => (/** @type {number} */ below) => {
  seed = (seed * 48271) % 2147483647;
  return seed % below;
};

/**
 * A disk after years of use: files in pieces, with holes between them.
 * @param {{ size: number, files: number, system: [at: number, clusters: number][], seed: number }} options
 */
export function usedDisk({ size, files, system, seed }) {
  const next = random(seed);
  /** @type {number[]} */
  const disk = new Array(size).fill(FREE);
  for (const [at, clusters] of system) disk.fill(SYSTEM, at, at + clusters);
  /** @type {[file: number, clusters: number][]} */
  const parts = [];
  for (let file = SYSTEM + 1; file <= SYSTEM + files; file++) {
    const count = next(5) < 3 ? 1 : 2 + next(6);
    for (let i = 0; i < count; i++) {
      const part = /** @type {[number, number]} */ ([file, count === 1 ? 3 + next(12) : 1 + next(3)]);
      parts.splice(next(parts.length + 1), 0, part);
    }
  }
  let at = 0;
  for (const [file, clusters] of parts) {
    if (next(7) === 0) at += 1 + next(4);
    for (let left = clusters; left > 0 && at < size; at++) {
      if (disk[at] !== FREE) continue;
      disk[at] = file;
      left--;
    }
  }
  return disk;
}

/** In how many pieces each file is. @param {number[]} disk @returns {Map<number, number>} */
export function pieces(disk) {
  const count = new Map();
  disk.forEach((file, i) => {
    if (file > SYSTEM && file !== disk[i - 1]) count.set(file, (count.get(file) ?? 0) + 1);
  });
  return count;
}

/**
 * The stripes for `diskMap()`.
 * @param {number[]} disk @param {number} [known] Clusters that were looked at so far.
 */
export function runs(disk, known = disk.length) {
  const count = pieces(disk);
  /** @type {[kind: string, clusters: number][]} */
  const out = [];
  disk.forEach((file, i) => {
    let kind = (count.get(file) ?? 0) > 1 ? "fragmented" : "contiguous";
    if (file === FREE) kind = "free";
    if (file === SYSTEM) kind = "system";
    if (i >= known) kind = "unknown";
    const last = out.at(-1);
    if (last?.[0] === kind) last[1]++;
    else out.push([kind, 1]);
  });
  return out;
}

/** Where every cluster belongs: each file whole, in the first hole it fits. @param {number[]} disk */
export function plan(disk) {
  /** @type {number[]} */
  const goal = disk.map((file) => (file === SYSTEM ? SYSTEM : FREE));
  /** @type {Map<number, number>} */
  const sizes = new Map();
  for (const file of disk) if (file > SYSTEM) sizes.set(file, (sizes.get(file) ?? 0) + 1);
  for (const [file, size] of sizes) {
    let [at, room] = [0, 0];
    while (room < size) {
      if (at >= goal.length) throw new Error("the disk is too full");
      room = goal[at++] === FREE ? room + 1 : 0;
    }
    goal.fill(file, at - size, at);
  }
  return goal;
}

/** Moves one cluster closer to its place. @param {number[]} disk @param {number[]} goal @returns Whether one had to. */
export function move(disk, goal) {
  const to = goal.findIndex((file, i) => file !== FREE && file !== disk[i]);
  const [wanted = FREE, present = FREE] = [goal[to], disk[to]];
  if (to < 0) return false;
  if (present === FREE) {
    disk[disk.findLastIndex((file, i) => file === wanted && goal[i] !== file)] = FREE;
    disk[to] = wanted;
  } else {
    disk[disk.lastIndexOf(FREE)] = present; // out of the way
    disk[to] = FREE;
  }
  return true;
}

/** The volumes of the window, in the order of its list. `size` is in clusters, `megabytes` in all. */
export const DISKS = [
  {
    name: "(C:)",
    megabytes: 4096,
    size: 480,
    files: 38,
    seed: 2007,
    system: /** @type {[number, number][]} */ ([
      [6, 14],
      [170, 38],
    ]),
  },
  {
    name: "Data (D:)",
    megabytes: 2080,
    size: 480,
    files: 36,
    seed: 98,
    system: /** @type {[number, number][]} */ ([[0, 5]]),
  },
];
