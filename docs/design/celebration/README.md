# Celebrations (SPEC.md §5.10)

What the first version does and how it is timed. Code: `packages/core/src/rules/celebrations.ts`
(what was earned) and `apps/web/components/celebration/` (how it looks).

| Moment | What the user sees |
| --- | --- |
| New country | The postmark lands on the tapped country (`MarkStamp`, 1.1 s) and the toast reads "Japonya · Gittim · 24. ülke!". No confetti, no full screen. |
| New continent | Full screen: teal postmark with the continent number, "5. kıta açıldı", continent name, confetti. |
| Collection completed | Full screen: coral postmark with a star, "Koleksiyon tamamlandı", collection name, confetti. |
| Title up | Full screen: primary-colored postmark with chevrons, "Yeni unvan", "Sınır Avcısı oldun!", confetti. |

When one mark earns several moments, the most important is the headline (collection, then
title, then continent) and the others are listed under "Ayrıca".

## Timing

- Card rises in 420 ms; the postmark lands in 700 ms (120 ms delay); confetti falls for 1.7 s with up to 320 ms stagger. Everything settles in under 2 s.
- The card stays until "Devam", a tap outside or Escape; focus returns to where it was.
- `prefers-reduced-motion`: no confetti, no movement, a 220 ms fade.

## When it fires

- Only after the user's own mark, and only once the interaction settles: after the first tap the status menu is open, so the decision waits until the menu closes. A first tap changed to İstiyorum never celebrates.
- Never on page load, for a removal or for a status change between Gittim and Yaşadım.
- Each full-screen moment is shown once: its key (e.g. `collection:first-5`) is stored in preferences, so removing and re-adding a country does not celebrate again.

## Not yet

- Share button on the moments: comes with the share card (§5.6).
- The map zooming to a new continent.
- Rare stamps (§5.11).
- Shaped loading animations: separate PR.

## Loading (SPEC.md §5.10)

No plain spinner. One component, `apps/web/components/loading/LoadingMark.tsx`, CSS and SVG only:

| Where | Animation | Appears after |
| --- | --- | --- |
| Between pages (`app/[lang]/loading.tsx`) | A plane flying a dashed route between two pins, "Yükleniyor…" | 300 ms |
| Globe data loading (~140 KB, first open) | A turning globe: meridians sweep across | 150 ms |
| Share card being drawn | A stamp being pressed, "Kartın hazırlanıyor…" | at once |

- Fast loads show nothing: the delay keeps the animation invisible, so it never flashes.
- With reduced motion nothing moves: the plane waits half way along its route.
- Every animation is a `role="status"` with words, so screen readers hear what is happening.
- Before stored marks are read, the summary numbers keep their place but stay hidden, so the page never flashes "0 ülke"; "Bu yıl" waits too.
