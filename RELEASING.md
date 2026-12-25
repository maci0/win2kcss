# Releasing

Releases are Git tags. Do not publish to npm.

## Steps

1. Bump version in `package.json`.
2. Add a dated section to `CHANGELOG.md` and update version URLs in `README.md` if needed.
3. Run `bun run check`.
4. Optionally verify packaging locally:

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

- `.github/workflows/release.yml`: verifies tag matches `package.json`, runs `bun run check --quick`, packs `win2kcss-X.Y.Z.tar.gz` and `SHA256SUMS.txt` via `scripts/pack.ts`, and publishes the GitHub Release using `CHANGELOG.md` notes.
- `.github/workflows/pages.yml`: builds and deploys `_site/` to GitHub Pages.
- `.github/workflows/ci.yml`: runs `bun run check` on `main` and PRs.

`win2kcss-X.Y.Z.tar.gz` ships `package.json`, `LICENSE`, `README.md`, `CHANGELOG.md`, and `dist/` under `win2kcss-X.Y.Z/`, supporting plain downloads and `bun add <url>`.
