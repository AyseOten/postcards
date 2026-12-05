# 0012 – No daily streak

- **Status:** accepted
- **Date:** 2026-12-04

## Context

Many apps keep users with a daily streak ("7 days in a row"). Travel is rare: people do not travel every day, and many travel a few times a year. A streak would break almost at once, and when it breaks, people tend to leave the app.

## Decision

Postcards has **no daily streak** and no notification that asks the user to open the app to keep one.

Postcards brings people back at the three moments around a trip instead:
- **Before:** wishlist countdown ("Japonya'ya 12 gün").
- **During:** location welcome on mobile.
- **After:** "Roma'dan döndün, kartpostalını oluştur".

It also uses goals that fit travel:
- "One country left" messages ("İskandinavya ve Kuzey'i tamamlamaya 1 ülke kaldı").
- Seasonal challenges ("2027'de 3 yeni ülke").
- Challenging friends.

## Consequences

- Daily active users is not the main metric. The closed beta looks at return after the first week and at sharing (ADR 0010).
- Weekly content (route of the week) and places like museums give reasons to open the app between trips without punishing a pause.
