/**
 * Everything CI runs, as one command. Steps that do not depend on each other
 * run at the same time. `--quick` leaves out the browser tests.
 */
const root = new URL("..", import.meta.url).pathname;
const quick = process.argv.includes("--quick");

/** Runs a command and prints its output in one piece when it is done. */
async function step(name: string, cmd: string[]): Promise<boolean> {
  const start = performance.now();
  const proc = Bun.spawn(cmd, { cwd: root, stdout: "pipe", stderr: "pipe", env: process.env });
  const [out, err, code] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  const seconds = ((performance.now() - start) / 1000).toFixed(1);
  console.log(`${code === 0 ? "ok    " : "FAILED"} ${name} (${seconds}s)`);
  if (code !== 0) console.log(out + err);
  return code === 0;
}

/** The steps of one stage at the same time. A failed stage ends the run. */
async function stage(...steps: Promise<boolean>[]): Promise<void> {
  if ((await Promise.all(steps)).includes(false)) process.exit(1);
}

const bun = process.execPath;
const zig = Bun.which("zig");
if (!zig) console.log("skipped zig: not installed");

await stage(
  step("lint and format", [bun, "x", "biome", "check", "--error-on-warnings", "."]),
  step("types", [bun, "x", "tsc", "--noEmit"]),
  step("build", [bun, "scripts/build.ts"]),
);
await stage(
  step("sizes", [bun, "scripts/sizes.ts"]),
  step("unit tests", [bun, "test", "./tests/unit"]),
  step("site", [bun, "scripts/site.ts", "--built"]),
  ...(zig ? [step("zig", [zig, "build", "test"]), step("zig fmt", [zig, "fmt", "--check", "build.zig"])] : []),
);
await stage(
  step("lint the site", [
    ...[bun, "x", "biome", "lint", "--error-on-warnings", "--vcs-use-ignore-file=false"],
    ...["_site/index.html", "_site/404.html", "_site/docs"],
  ]),
  ...(quick ? [] : [step("browser tests", [bun, "scripts/browser-tests.ts"])]),
);
