/** Simulated cluster-list disks for demo Disk Defragmenter. */

/** What a cluster holds. Larger numbers are files. */
export const FREE = 0;
export const SYSTEM = 1;

/** Deterministic PRNG. */
const random = (seed: number) => (below: number) => {
  seed = (seed * 48271) % 2147483647;
  return seed % below;
};

/**  Generates a fragmented disk with gaps between file extents. */
export function usedDisk({
  size,
  files,
  system,
  seed,
}: {
  size: number;
  files: number;
  system: [at: number, clusters: number][];
  seed: number;
}) {
  const next = random(seed);
  const disk: number[] = new Array(size).fill(FREE);
  for (const [at, clusters] of system) disk.fill(SYSTEM, at, at + clusters);
  const parts: [file: number, clusters: number][] = [];
  for (let file = SYSTEM + 1; file <= SYSTEM + files; file++) {
    const count = next(5) < 3 ? 1 : 2 + next(6);
    for (let i = 0; i < count; i++) {
      const part = [file, count === 1 ? 3 + next(12) : 1 + next(3)] as [number, number];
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

/** In how many pieces each file is. */
export function pieces(disk: number[]): Map<number, number> {
  const count = new Map();
  disk.forEach((file, i) => {
    if (file > SYSTEM && file !== disk[i - 1]) count.set(file, (count.get(file) ?? 0) + 1);
  });
  return count;
}

/** The stripes for `diskMap()`. */
export function runs(disk: number[], known: number = disk.length) {
  const count = pieces(disk);
  const out: [kind: string, clusters: number][] = [];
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

/** Target layout: each file contiguous in the first hole that fits. */
export function plan(disk: number[]) {
  const goal: number[] = disk.map((file) => (file === SYSTEM ? SYSTEM : FREE));
  const sizes: Map<number, number> = new Map();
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

/**
 * Moves one cluster toward its target slot.
 * @returns Whether a move occurred.
 */
export function move(disk: number[], goal: number[]) {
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

/** Demo volumes in display order (`size` in clusters, total `megabytes`). */
export const DISKS = [
  {
    name: "(C:)",
    megabytes: 4096,
    size: 480,
    files: 38,
    seed: 2007,
    system: [
      [6, 14],
      [170, 38],
    ] as [number, number][],
  },
  {
    name: "Data (D:)",
    megabytes: 2080,
    size: 480,
    files: 36,
    seed: 98,
    system: [[0, 5]] as [number, number][],
  },
];
