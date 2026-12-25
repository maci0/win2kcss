# Releasing

Releases are Git tags. Do not publish to npm.

## Steps

1. Set the new version in `package.json` and `build.zig.zon`.
2. Add a dated section for the version to `CHANGELOG.md` and update the example version in `README.md` if needed.
3. Run the full check locally:

   ```sh
   bun run check
   ```

4. Optionally verify the release archive locally:

   ```sh
   bun scripts/pack.ts /tmp/win2kcss-test.tar.gz
   ```

5. Commit, tag and push:

   ```sh
   git add package.json build.zig.zon CHANGELOG.md README.md
   git commit -m "release vX.Y.Z"
   git tag -a vX.Y.Z -m "vX.Y.Z"
   git push origin main vX.Y.Z
   ```

## What happens on push

- `.github/workflows/release.yml` verifies that the tag matches `package.json` and `build.zig.zon`, runs `bun run check --quick`, builds `win2kcss-X.Y.Z.tar.gz` and `SHA256SUMS.txt` via `scripts/pack.ts`, and creates the GitHub Release with notes from `CHANGELOG.md`.
- `.github/workflows/pages.yml` builds `_site/` and publishes it to GitHub Pages.
- `.github/workflows/ci.yml` runs `bun run check` on `main` and pull requests.

The archive `win2kcss-X.Y.Z.tar.gz` contains `build.zig`, `build.zig.zon`, `package.json`, `LICENSE`, `README.md`, `CHANGELOG.md` and `dist/` under a single top-level directory `win2kcss-X.Y.Z/`, so it works for plain HTML downloads, `bun add <url>`, and `zig fetch --save <url>`.
