/** Runs all CI stages in parallel where independent; `--quick` skips browser tests. */
const root = new URL("..", import.meta.url).pathname;
const quick = process.argv.includes("--quick");

/** Runs a command and prints buffered output on completion. */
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

/** Runs one stage's steps in parallel; exits on failure. */
async function stage(...steps: Promise<boolean>[]): Promise<void> {
  if ((await Promise.all(steps)).includes(false)) process.exit(1);
}

const bun = process.execPath;

await stage(
  step("lint and format", [bun, "x", "biome", "check", "--error-on-warnings", "."]),
  step("build", [bun, "scripts/build.ts"]),
);
await stage(
  step("types", [bun, "check", "--no-script"]),
  step("css grammar", [bun, "scripts/validate-css.ts"]),
  step("sizes", [bun, "scripts/sizes.ts"]),
  step("unit tests", [bun, "test", "./tests/unit"]),
  step("site", [bun, "scripts/site.ts", "--built"]),
);
await stage(
  step("lint the site", [
    ...[bun, "x", "biome", "lint", "--error-on-warnings", "--vcs-use-ignore-file=false"],
    ...["_site/index.html", "_site/404.html", "_site/docs"],
  ]),
  ...(quick ? [] : [step("browser tests", [bun, "scripts/browser-tests.ts"])]),
);
