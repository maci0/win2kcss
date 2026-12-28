/**
 * Runs Playwright tests per engine inside the matching Playwright Docker image
 * (required for snapshot parity) unless already inside `/ms-playwright`.
 * Forwards args (`--update-snapshots`); `--project=NAME` filters engines.
 */
import { existsSync } from "node:fs";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const all = ["chromium", "firefox", "webkit", "chromium-125", "chromium-150"];
const { version } = await Bun.file(`${root}node_modules/@playwright/test/package.json`).json();

/** The browser directory only the image has. */
const inImage = existsSync("/ms-playwright");
const image = `mcr.microsoft.com/playwright:v${version}-noble`;
const chosen: string[] = [];
const args: string[] = [];
for (let i = 2; i < process.argv.length; i++) {
  const arg = process.argv[i] as string;
  if (arg.startsWith("--project=")) chosen.push(arg.slice("--project=".length));
  else if (arg === "--project" && i + 1 < process.argv.length) chosen.push(process.argv[++i] as string);
  else args.push(arg);
}
const unknown = chosen.find((name) => !all.includes(name));
if (unknown !== undefined) throw new Error(`no project ${unknown}, only ${all.join(", ")}`);
const parts = chosen.length > 0 ? chosen : all;

if (
  !inImage &&
  Bun.spawnSync(["docker", "image", "inspect", image], { stdout: "ignore", stderr: "ignore" }).exitCode !== 0
) {
  const pull = Bun.spawnSync(["docker", "pull", image], { stdout: "inherit", stderr: "inherit" });
  if (pull.exitCode !== 0) process.exit(pull.exitCode ?? 1);
}

const light = new Set(["chromium-125", "chromium-150"]);
const hostCpus = availableParallelism();
const heavyParts = parts.filter((part) => !light.has(part)).length;
const reservedLight = (parts.length - heavyParts) * 2;
const heavyWorkers = process.env.CI
  ? 2
  : Math.max(2, Math.min(8, Math.floor(Math.max(2, hostCpus - reservedLight) / Math.max(1, heavyParts))));
const workersFor = (part: string) => Number(process.env.PLAYWRIGHT_WORKERS) || (light.has(part) ? 2 : heavyWorkers);

const command = (part: string) => {
  const workers = workersFor(part);
  const run = ["node", "node_modules/@playwright/test/cli.js", "test", `--project=${part}`, ...args];
  const display = ["xvfb-run", "--auto-servernum", "--server-args=-screen 0 1920x2160x24"];
  const test = part === "firefox" ? [...display, ...run] : run;
  if (inImage) return test;
  return [
    ...["docker", "run", "--rm", "--init", "--ipc=host", "--network=none", `--cpus=${workers}`],
    ...[
      "--user",
      `${process.getuid?.()}:${process.getgid?.()}`,
      "--env",
      "HOME=/tmp",
      "--env",
      `TEST_PART=${part}`,
      "--env",
      `PLAYWRIGHT_WORKERS=${workers}`,
    ],
    ...(process.env.CI ? ["--env", `CI=${process.env.CI}`] : []),
    ...["--volume", `${root}:/work`, "--workdir", "/work"],
    image,
    ...test,
  ];
};

const results = await Promise.all(
  parts.map(async (part) => {
    const proc = Bun.spawn(command(part), {
      cwd: root,
      env: { ...process.env, TEST_PART: part, PLAYWRIGHT_WORKERS: String(workersFor(part)) },
      stdout: "pipe",
      stderr: "pipe",
    });
    const [out, err, code] = await Promise.all([
      new Response(proc.stdout).text(),
      new Response(proc.stderr).text(),
      proc.exited,
    ]);
    console.log(`\n== ${part}: ${code === 0 ? "passed" : "FAILED"}\n${out}${err}`);
    return code === 0;
  }),
);
if (results.includes(false)) process.exit(1);
