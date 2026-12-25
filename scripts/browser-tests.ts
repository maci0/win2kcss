/**
 * Runs the browser tests, one process per engine. Pictures only match in the
 * Playwright image they were made in, so outside it this starts that image with
 * docker. Arguments go to Playwright: `bun run test --update-snapshots`. Options
 * `--project=NAME` limit the run to those engines.
 */
import { existsSync } from "node:fs";

const root = new URL("..", import.meta.url).pathname;
const all = ["chromium", "firefox", "webkit", "chromium-125", "chromium-150"];
const { version } = await Bun.file(`${root}node_modules/@playwright/test/package.json`).json();

/** The browser directory only the image has. */
const inImage = existsSync("/ms-playwright");
const option = "--project=";
const chosen = process.argv.filter((arg) => arg.startsWith(option)).map((arg) => arg.slice(option.length));
const unknown = chosen.find((name) => !all.includes(name));
if (unknown !== undefined) throw new Error(`no project ${unknown}, only ${all.join(", ")}`);
const parts = chosen.length > 0 ? chosen : all;
const args = process.argv.slice(2).filter((arg) => !arg.startsWith(option));

const command = (part: string) => {
  const test = ["node", "node_modules/@playwright/test/cli.js", "test", `--project=${part}`, ...args];
  if (inImage) return test;
  return [
    ...["docker", "run", "--rm", "--init", "--ipc=host", "--network=none", "--cpus=2"],
    ...["--user", `${process.getuid?.()}:${process.getgid?.()}`, "--env", "HOME=/tmp", "--env", `TEST_PART=${part}`],
    ...["--volume", `${root}:/work`, "--workdir", "/work"],
    `mcr.microsoft.com/playwright:v${version}-noble`,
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
