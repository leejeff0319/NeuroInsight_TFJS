<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Tests

- Run `npm test` (Playwright, the quick set; see `tests/README.md`) after any change, and report the result.
- Run `npm run test:full` (everything, including the `@heavy` 3D hero and model tests) before committing or
  opening a PR, and whenever the hero, the classifier, or shared layout code changes. CI runs the full suite.
- Never delete, skip (`.skip`, `.fixme`, `.only`) or loosen a test unless the feature it covers is removed or the owner says so.
- When a test fails, fix the code. Update an expectation only when the behaviour change is intended, and say so.
- Add tests with every new feature.
