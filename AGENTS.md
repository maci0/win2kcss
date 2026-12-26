# Repository rules

Read [CONTRIBUTING.md](CONTRIBUTING.md) first (layout, naming, modules, tests).

- Run `bun run check` (matches CI) before pushing to `main`.
- `dist/`, `_site/`, and `native.css` (from `scripts/native.ts`) are generated; never hand-edit `native.css`. Edit `src/`, `site/`, and `scripts/`.
- Never commit anything extracted or traced from Windows; measure in a scratch directory outside the repo.
- Never mention models, assistants, or tools as authors in commits, PRs, releases, docs, or the site.
- Never publish to npm; releases are tags ([RELEASING.md](RELEASING.md)).
- `docs/provenance.md` is append-only.

## Documentation and comments

Before completing any task that adds or edits docs, site prose, or comments, evaluate only affected content and relevant dependencies (never repo-wide):

- Maximize information density: cut filler, redundancy, and overlap without altering meaning, precision, scope, applicability, or precedence.
- Use plain, direct prose: no AI-slop clichés, inflated qualifiers, formulaic phrasing, or gratuitous em-dashes.
- Preserve all constraints, invariants, requirements, prohibitions, exceptions, verification steps, normative terms (MUST/SHOULD/MAY), qualifiers, ordering, paths, commands, references, statuses, and decisions.
- Leave functional code, machine-readable directives, type/JSDoc annotations, and tooling-sensitive comments unchanged (e.g., `site/topics/*.html` headers, `scripts/modules.ts`-parsed doc comments).
- Prioritize accuracy, completeness, and clarity over brevity; leave text unchanged when equivalence is uncertain or savings are negligible.
