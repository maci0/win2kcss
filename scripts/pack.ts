/**
 * Builds dist/ and packs the release tarball `win2kcss-<version>.tar.gz`.
 * The archive works as a plain download, a `bun add <url>` package, and a
 * `zig fetch --save <url>` package.
 */
import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { build } from "./build.ts";

const root = new URL("..", import.meta.url).pathname;

async function main(): Promise<void> {
  const { version } = await Bun.file(`${root}package.json`).json();
  const zon = await Bun.file(`${root}build.zig.zon`).text();
  const zonVersion = zon.match(/\.version\s*=\s*"([^"]+)"/)?.[1];
  if (zonVersion !== version) {
    throw new Error(`version mismatch: package.json has ${version}, build.zig.zon has ${zonVersion}`);
  }

  const arg = process.argv.slice(2).find((a) => !a.startsWith("-"));
  const out = resolve(arg ?? `${root}win2kcss-${version}.tar.gz`);
  if (!process.argv.includes("--built")) await build();

  const stage = await mkdtemp(join(tmpdir(), "win2kcss-pack-"));
  try {
    const dir = join(stage, `win2kcss-${version}`);
    for (const entry of [
      "build.zig",
      "build.zig.zon",
      "package.json",
      "LICENSE",
      "README.md",
      "CHANGELOG.md",
      "dist",
    ]) {
      await cp(`${root}${entry}`, join(dir, entry), { recursive: true });
    }
    const proc = Bun.spawn(["tar", "-czf", out, "-C", stage, `win2kcss-${version}`], {
      stdout: "inherit",
      stderr: "inherit",
    });
    if ((await proc.exited) !== 0) throw new Error("tar failed");
    const size = Bun.file(out).size;
    console.log(`${out} (${(size / 1024).toFixed(1)} KB)`);
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}

await main();
