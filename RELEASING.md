# Releasing

Releases are Git tags. Do not publish to npm.

## Steps

1. Bump `package.json` version.
2. Add a dated `CHANGELOG.md` section and update `README.md` version URLs if needed.
3. Run `bun run check`.
4. Optional local package check:

   ```sh
   bun scripts/pack.ts /tmp/win2kcss-test.tar.gz
   ```

5. Commit, tag, and push:

   ```sh
   git add package.json CHANGELOG.md README.md
   git commit -m "release vX.Y.Z"
   git tag -a vX.Y.Z -m "vX.Y.Z"
   git push origin main vX.Y.Z
   ```

## Automation

- `.github/workflows/release.yml`: checks tag matches `package.json`, runs `bun run check --quick`, packs `win2kcss-X.Y.Z.tar.gz` and `SHA256SUMS.txt` via `scripts/pack.ts`, and publishes the GitHub Release from `CHANGELOG.md`.
- `.github/workflows/pages.yml`: builds and deploys `_site/` to GitHub Pages.
- `.github/workflows/ci.yml`: runs `bun run check` on `main` and PRs.

`win2kcss-X.Y.Z.tar.gz` ships `package.json`, `LICENSE`, `README.md`, `CHANGELOG.md`, and `dist/` under `win2kcss-X.Y.Z/` for plain downloads and `bun add <url>`.
