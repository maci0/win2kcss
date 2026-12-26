/** The disks of the demo's Disk Defragmenter. */
import { expect, test } from "bun:test";
import { DISKS, FREE, move, pieces, plan, runs, SYSTEM, usedDisk } from "../../site/js/disk.js";

const sizes = (disk: number[]) => {
  const out: Record<number, number> = {};
  for (const file of disk) out[file] = (out[file] ?? 0) + 1;
  return out;
};
const system = (disk: number[]) => disk.flatMap((file, i) => (file === SYSTEM ? [i] : []));

test.each(DISKS)("$name starts in pieces, with room to move", ({ files, ...options }) => {
  const disk = usedDisk({ files, ...options });
  expect(disk).toHaveLength(options.size);
  expect(pieces(disk).size).toBe(files);
  expect([...pieces(disk).values()].filter((count) => count > 1).length).toBeGreaterThan(files * 0.2);
  expect(sizes(disk)[FREE]).toBeGreaterThan(options.size * 0.15);
});

test.each(DISKS)("$name ends with whole files and loses nothing", (options) => {
  const disk = usedDisk(options);
  const before = [...disk];
  const goal = plan(disk);
  let moves = 0;
  while (move(disk, goal)) expect(++moves).toBeLessThan(options.size * 3);
  expect(disk).toEqual(goal);
  expect(sizes(disk)).toEqual(sizes(before));
  expect(system(disk)).toEqual(system(before));
  expect(new Set(pieces(disk).values())).toEqual(new Set([1]));
  expect(move(disk, plan(disk))).toBe(false);
});

test("runs cover the disk, and only what was looked at", () => {
  const disk = [2, 2, FREE, 3, SYSTEM, 3];
  expect(runs(disk)).toEqual([
    ["contiguous", 2],
    ["free", 1],
    ["fragmented", 1],
    ["system", 1],
    ["fragmented", 1],
  ]);
  expect(runs(disk, 2)).toEqual([
    ["contiguous", 2],
    ["unknown", 4],
  ]);
});
