/**
 * Runs Playwright tests per engine inside the matching Playwright Docker image
 * (required for snapshot parity) unless already inside `/ms-playwright`.
 * Forwards args (`--update-snapshots`); `--project=NAME` filters engines.
 */
import { existsSync } from "node:fs";

const root = new URL("..", import.meta.url).pathname;
const all = ["chromium", "firefox", "webkit", "chromium-125", "chromium-150"];
const { version } = await Bun.file(`${root}node_modules/@playwright/test/package.json`).json();

/** The browser directory only the image has. */
const inImage = existsSync("/ms-playwright");
const image = `mcr.microsoft.com/playwright:v${version}-noble`;
const option = "--project=";
const chosen = process.argv.filter((arg) => arg.startsWith(option)).map((arg) => arg.slice(option.length));
const unknown = chosen.find((name) => !all.includes(name));
if (unknown !== undefined) throw new Error(`no project ${unknown}, only ${all.join(", ")}`);
const parts = chosen.length > 0 ? chosen : all;
const args = process.argv.slice(2).filter((arg) => !arg.startsWith(option));

if (
  !inImage &&
  Bun.spawnSync(["docker", "image", "inspect", image], { stdout: "ignore", stderr: "ignore" }).exitCode !== 0
) {
  const pull = Bun.spawnSync(["docker", "pull", image], { stdout: "inherit", stderr: "inherit" });
  if (pull.exitCode !== 0) process.exit(pull.exitCode ?? 1);
}

const command = (part: string) => {
  const test = ["node", "node_modules/@playwright/test/cli.js", "test", `--project=${part}`, ...args];
  if (inImage) return test;
  return [
    ...["docker", "run", "--rm", "--init", "--ipc=host", "--network=none", "--cpus=2"],
    ...["--user", `${process.getuid?.()}:${process.getgid?.()}`, "--env", "HOME=/tmp", "--env", `TEST_PART=${part}`],
    ...["--volume", `${root}:/work`, "--workdir", "/work"],
    image,
    ...test,
  ];
};

const results = await Promise.all(
  parts.map(async (part) => {
    const proc = Bun.spawn(command(part), {
      cwd: root,
      env: { ...process.env, TEST_PART: part },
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
