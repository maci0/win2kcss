# Repository rules

Read [CONTRIBUTING.md](CONTRIBUTING.md) first (layout, naming, modules, tests).

- Run `bun run check` (matches CI) before pushing to `main`.
- `dist/` and `_site/` are generated; edit `src/`, `site/`, and `scripts/`.
- `native.css` is generated from component rules by `scripts/native.ts`; never hand-edit it.
- Never commit anything extracted or traced from Windows; measure in a scratch directory outside the repo.
- Never mention models, assistants, or tools as authors in commits, PRs, releases, docs, or the site.
- Never publish to npm; releases are tags ([RELEASING.md](RELEASING.md)).
- `docs/provenance.md` is append-only.

## Documentation and comments

Before completing any task that adds or edits docs or code comments, review only the affected content and relevant dependencies (do not run repo-wide reviews; keep `docs/provenance.md` append-only):

- Minimize wording, filler, and overlap without changing meaning, intent, precision, scope, applicability, or precedence.
- Preserve all constraints, invariants, requirements, prohibitions, exceptions, normative terms (MUST/SHOULD/MAY), qualifiers, ordering, paths, commands, references, statuses, and decisions.
- Preserve functional code, machine-readable directives, type/JSDoc annotations, and tooling-sensitive comments unchanged (e.g., `site/topics/*.html` headers, `scripts/modules.ts`-parsed doc comments).
- Prioritize accuracy and clarity over brevity; leave text unchanged if semantic equivalence is uncertain or condensation gain is negligible.
