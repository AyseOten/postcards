# Postcards

Your travel world in one place: where you've been, where you lived, where you want to go, and your trips as digital postcards.

**Live demo:** [add your Vercel link]
**Status:** Phase 1 in progress; web, iPhone and Android launch together after a closed beta
**Name:** "Postcards" is a working name
**Instagram:** [@postcards.fromworld](https://www.instagram.com/postcards.fromworld)

<!-- Add a screenshot or GIF here: ![Postcards](docs/screenshot.png) -->

## The problem

Travelers want a fun way to see where they have been and where they want to go, and to share it. Most travel-map apps ask you to sign up first and stop at coloring a map, so people use them once and forget them.

## What Phase 1 does

- Mark countries on a world map as **visited**, **lived** or **want to go**
- Add a first visit year and a short note to each country
- Fun travel stats: countries, continents, most visited continent, first trip
- A digital passport: a stamp for every country, rare stamps and collections to complete (including Schengen)
- A small celebration for every new country, bigger ones for milestones
- A 1080×1350 card ready for Instagram
- Compare maps with a friend through a link: "Birlikte gidebileceğiniz 4 ülke"
- Five tabs (Map, Trips, Explore, Friends, Passport); Turkish and English
- No sign-up: data stays in your browser

## What I left out on purpose

Phase 1 tests one question: **do people enjoy building their map, come back to complete collections and compare with their friends?** The rest comes in later phases.

| Postponed                                                                  | Phase        | Reason                                                                    |
| -------------------------------------------------------------------------- | ------------ | ------------------------------------------------------------------------- |
| Country pages, ratings and "what to buy" lists                             | Phase 2      | The content people save most on Instagram; works on the device            |
| Trips, flights, timeline, yearly recap                                     | Phase 3      | Works on the device before accounts exist                                 |
| Sign-in, postcards with photos, synced lists, community ratings, following | Phase 4      | Ask for an account only after the user has something to lose              |
| Cities and pins, museums and UNESCO sites                                  | Phase 5      | Countries first; cities add a second level on the same model (ADR 0021)   |
| Mobile app                                                                 | Phase 6      | The shared packages are ready for it                                      |
| Curated content, email, store pages                                        | Phase 7      | Needs the product to be complete first                                    |
| Paid features, province painting, groups                                   | After launch | Features with a running cost come last; everything without one stays free |

The full plan is in [`ARCHITECTURE.md`](ARCHITECTURE.md).

## Architecture in short

- **Monorepo**: Next.js web app now, Expo mobile app later, shared TypeScript packages for domain logic, data access, design tokens and translations.
- **Repository pattern**: Phases 1–3 store data on the device; Phase 4 switches to Supabase without changing the UI.
- **Supabase** from Phase 4: PostgreSQL with Row Level Security, Auth, Edge Functions. Photos in Cloudflare R2 (ADR 0013).

## How I built it

I build Postcards with an AI-native, spec-driven workflow, the same way I work in my day job:

1. **Spec first.** [`SPEC.md`](SPEC.md) defines the problem, scope, out of scope and acceptance criteria for the current phase.
2. **Rules for the agent.** [`CLAUDE.md`](CLAUDE.md) gives the AI coding agent the architecture rules, commands and way of working (plan first, small PRs, tests before done).
3. **Build with Claude Code.** For each spec section, the agent proposes a plan, I review and correct it, then it implements the code and tests.
4. **Review and verify.** I review every diff, CI runs lint, tests and build, and I check the app on mobile before merging.

Real examples of this process are in [`docs/ai-workflow.md`](docs/ai-workflow.md).

<!-- Add 1–2 real examples here after you build. -->

## Tech stack

Next.js · TypeScript · pnpm + Turborepo · d3-geo · Jest · GitHub Actions · Vercel · Supabase (Phase 4) · Cloudflare R2 (Phase 4) · Expo (Phase 6)

## Run locally

Requires Node.js 24 or newer (see `.nvmrc`) and pnpm 12 (`npm install -g pnpm@12`, or `corepack enable` where corepack is available).

```bash
pnpm install
pnpm dev     # web app on http://localhost:3000
pnpm lint    # ESLint + TypeScript in every package
pnpm test    # Jest in every package
pnpm build   # production build
```

## Deploy

The web app is deployed on [Vercel](https://vercel.com) from this repository.

1. On vercel.com: **Add New… → Project**, import the GitHub repository.
2. **Root Directory:** `apps/web` (keep "Include files outside the root directory" enabled; the app uses the shared packages).
3. **Framework Preset:** Next.js (detected).
4. **Install** and **Build** commands come from [`apps/web/vercel.json`](apps/web/vercel.json); leave the overrides in the dashboard off:
   - Install: `pnpm install --frozen-lockfile` (pnpm version from `packageManager` in the root `package.json`)
   - Build: `cd ../.. && pnpm turbo run build --filter=@postcards/web`
5. **Node.js version:** 24.x or newer (Project Settings → Build and Deployment).
6. No environment variables are needed yet. From Phase 4 the Supabase and R2 keys are added here, never committed.

Every push to `main` deploys to production; every pull request gets a preview URL.

## Data and photo credits

- Country facts (currency): [Wikidata](https://www.wikidata.org), CC0.
- Airports (IATA code, name, city, coordinates): [OurAirports](https://ourairports.com/data/), public domain; with thanks (ADR 0015).
- Country photos: [Wikimedia Commons](https://commons.wikimedia.org) and Wikivoyage banners. Each photo's author and licence are shown on the country page (ADR 0022).
- Country data and map sources: see `packages/core/README.md`.

## License

Copyright © 2026 Ayşe Öten. All rights reserved. The code is public to be read and reviewed only; copying, reusing or deploying it needs written permission. See [LICENSE](LICENSE); third-party data and fonts keep their own licences.
