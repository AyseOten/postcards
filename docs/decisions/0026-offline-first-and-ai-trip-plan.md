# 0026: Offline first with an optional account; the AI trip plan

- Status: Accepted (2026-12-07, product owner)
- Changes: ARCHITECTURE §10 (mobile used the account as the source and the device as a cache). Adds detail to ADR 0014 (AI trip plan).

## 1. Offline first, account optional

The product owner: "kişi isterse sadece kendi bilgileriyle girecek, internete girmeden bakacak, düzenleyecek; isteyen de hesabıyla girecek, daha çok özelliğe ulaşacak."

- **Guest mode stays forever.**
  - Without an account, everything the user owns lives on the device: marks, ratings, lists, routes, memories, trips, settings.
  - On mobile it works fully offline: viewing, marking, editing, the passport and the share card.
  - On the web the same holds once the app has loaded. A full offline web version would need a service worker (PWA), which is a later step.
- **What needs the internet:**
  - country photos (shown with a plain fallback when offline);
  - opening someone else's link;
  - the AI trip plan.
- **An account is optional** and adds: backup and sync across devices, follows and comments, public lists and profiles, photos on memories (Phase 4), and the paid features (§2).
- **With an account, the device keeps a full copy** and stays usable offline. Changes made offline are queued and sent when the connection comes back. A conflict on the same record keeps the newest change, with an undo.
- **First sign-in:** the guest data is uploaded once (as planned for Phase 4). Signing out keeps a local copy only if the user chooses to.

## 2. AI trip plan (paid)

- **Where:** at the top of "Seyahatlerim" (Trips tab), a "Yeni seyahat planı oluştur" button.
- **Input:**
  - the destination: a country, or cities picked from a list (Phase 5);
  - departure and return dates (or a number of days);
  - optionally, interests from the user's own lists and ratings.
- **Output:** a day-by-day plan, saved as an **editable trip draft**: days, stops, notes. The user can change everything, and nothing is shared.
- **Paid only:**
  - it needs an account and the `ai-trip-plan` entitlement (ADR 0014), checked on the server (`POST /api/ai/trip-plan`, with a monthly limit), and the AI key stays on the server;
  - without the entitlement, the button shows what the feature does and how to unlock it;
  - making a trip by hand stays free.
- **Privacy:** the trip dates are upcoming travel dates, so they never go into a share link or public page (ARCHITECTURE §13). Only the destination, dates and chosen interests are sent to the AI provider, never memories, companions or notes. The provider is chosen at build time; the choice and its data terms get their own ADR.
- **When:** after accounts and payments exist (after launch). Nothing is built before then, because it needs a paid AI service.

## Consequences

- Repositories keep one interface. There is a local implementation (guest), and later a synced one: the local store plus a sync queue to Supabase, for web and mobile alike.
- The trips spec (Phase 3) leaves room for a plan-made draft: the same `Trip` type, marked as made by the plan.
