# Rules for this repository

Read [CONTRIBUTING.md](CONTRIBUTING.md) first: layout, naming, modules, tests. Then:

- `bun run check` is what CI runs. Run it before you push to `main`.
- `dist/` and `_site/` are generated. Edit `src/`, `site/` and `scripts/`.
- `native.css` is generated from the component rules by `scripts/native.ts`. Do not write it by hand.
- Never commit anything extracted or traced from Windows. Measure in a scratch directory outside the repository.
- Do not mention models, assistants or tools as authors in commits, pull requests, releases, docs or the site.
- Do not publish to npm. Releases are tags; [RELEASING.md](RELEASING.md) has the steps.
- `docs/provenance.md` is append-only.
