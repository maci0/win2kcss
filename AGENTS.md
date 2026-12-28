# Repository rules

Read [CONTRIBUTING.md](CONTRIBUTING.md) first (layout, naming, modules, tests).

- Run `bun run check` (matches CI) before pushing to `main`.
- `dist/`, `_site/`, and `native.css` (from `scripts/native.ts`) are generated; never hand-edit them. Edit `src/`, `site/`, and `scripts/`.
- Never commit anything extracted or traced from Windows; measure in a scratch directory outside the repo.
- Never mention models, assistants, or tools as authors in commits, PRs, releases, docs, or the site.
- Never publish to npm; releases are tags ([RELEASING.md](RELEASING.md)).
- `docs/provenance.md` is append-only.

## Documentation and comments

Before completing any task that adds or edits docs, site prose, or comments, check only the affected content and relevant dependencies (never repo-wide) against these rules:

- Minimize wording: cut filler, redundancy, and needless qualifiers, and merge overlapping statements, without changing meaning, precision, scope, applicability, or precedence.
- Write plain, direct, unambiguous prose in compact structures, without clichés, formulaic phrasing, or gratuitous em-dashes.
- Preserve all constraints, invariants, requirements, prohibitions, exceptions, conditions, verification steps, normative terms (MUST/SHOULD/MAY), meaningful qualifiers, ordering, dependencies, paths, commands, references, statuses, and decisions.
- Never add assumptions, alter behavior, weaken requirements, or omit actionable information.
- Leave functional code, directives, type/JSDoc annotations, and tooling-sensitive comments unchanged (e.g., `site/topics/*.html` headers, `scripts/modules.ts`-parsed doc comments).
- Accuracy, completeness, and clarity outrank brevity; leave text unchanged when equivalence is uncertain or savings are negligible.
