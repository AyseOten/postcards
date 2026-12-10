# 0036. Vercel builds only when the web can have changed

Date: 2026-12-10 · Status: accepted (product owner, 2026-12-10)

## Context
Vercel's free plan limits deployments per day. On 2026-12-10 the limit was reached ("Deployment rate limited — retry in 24 hours"), and the Vercel check of #209 failed although lint, tests and build passed.

That day many PRs changed only the phone app (`apps/mobile`) or documents (`docs`). Vercel still built a preview of the web site for every push. We do not pay for a larger plan.

## Decision
`apps/web/vercel.json` gets an `ignoreCommand`: Vercel skips the build when the pushed commit changes nothing the web is built from.
- **What counts:** `apps/web` itself, `packages/*`, the root `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml` and `turbo.json`.
- **How it compares:** `git diff --quiet HEAD^ HEAD -- …` exits with 0 (skip) when none of these changed, and with 1 (build) otherwise.
- **On `main`:** a merge commit's first parent is the previous `main`, so a merge builds whenever the PR touched any of these.
- **Pushes to a PR:** a branch push is compared with its own previous commit. A push that only changes docs or the phone app skips; the preview from the last web change stays up.

## Alternatives considered
- **A paid plan.** No paid services.
- **`turbo-ignore`.** It is more exact, using Turborepo's graph, but it is downloaded at every build (`npx`). `packages/*` changes are rare enough that "any package changed" is fine.
- **Turning previews off.** Previews are useful for reviewing web PRs.

## Consequences
- **Previews:** PRs that only touch the phone app or docs show Vercel as "Ignored" (skipped) instead of building a preview.
- **Package changes:** a change in `packages/*` still builds the web, even when the change only matters to the phone. This is accepted as rare.
- **Grouping fixes:** fixes to the same PR are pushed together where possible, so fewer builds are started.
