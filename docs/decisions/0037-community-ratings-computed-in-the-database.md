# 0037. Community ratings are computed in the database

Date: 2026-12-12 · Status: accepted (product owner approved the plan, 2026-12-12)

## Context
Phase 2 spec §6 wrote the rules for everyone's averages per country and category ("Japonya · Alışveriş 4,8 · 1.240 kişi"); SPEC.md §5.5 places them in Phase 4. Ratings already sync to `public.ratings`, but RLS lets each user read only their own rows. The web and the phone both need the averages, and the phone has no Supabase client yet.

## Decision
- **Where:** one database function, `public.community_ratings(country)`, `security definer`. It reads every row as its owner and returns only `category`, `average` and `raters`. RLS on `public.ratings` is unchanged, so no one can read another person's rating.
- **Rules:**
  - Only signed-in accounts count (rows exist only for accounts).
  - The account must be at least 7 days old.
  - The account must mark the country visited or lived right now, and the rating must not be deleted.
  - The average is a trimmed mean without the top and bottom 10%.
  - A category is returned only from 20 raters; below that its count is not returned either.
  - Left out of every average: an account with at least 5 scores that are all the same, and an account that rated 15 or more countries within 10 minutes.
- **Burst check:** it uses each rating's own `updated_at`, so a first sign-in that uploads months of ratings at once is not a burst.
- **Rate limit on writes:** none. A limit on `public.ratings` writes would break that first upload and the sync. The burst rule makes fast mass rating useless instead; a write limit can be added later if abuse shows up.
- **Access:** both apps read `/api/community-ratings?country=JP` on the web. It calls the function with the anon key and is cached by the CDN for an hour. Nothing about the user goes into the request. `packages/data` (`HttpCommunityRatingsRepository`) keeps answers in memory for an hour and checks them with `checkCommunityScores` from core.
- **Screen:** under each category, "Herkes 4,8 · 1.240 kişi". When no category has 20 raters, one line: "henüz yeterli puan yok". Offline, nothing.

## Alternatives considered
- **A public view or a materialized table.** It would need its own RLS and a refresh job. A function is enough while users are few; the CDN cache keeps the load low.
- **Calling Supabase from the phone directly.** The phone has no Supabase client before its sign-in step. The web route serves both apps the same way, like rates and weather.
- **Computing in the app from raw rows.** It would expose everyone's ratings.

## Consequences
- Before launch, no country reaches 20 raters, so every page says "henüz yeterli puan yok".
- Ratings given on the phone count only once the phone gets sign-in and sync.
- `updated_at` is set by the device, so a determined user could fake spread-out times. The other rules (account age, mark required, trimmed mean, one rating per account) still hold.
- "Bildir" on a country's ratings (spec §6 rule 5) comes in a separate small PR.
