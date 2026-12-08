# 0027. Schengen visa numbers and the daily rate on the country page

Date: 2026-12-08 · Status: accepted

## Context
The product owner asked for three things in a country's "Kısaca" card:
- the currency's value in the home currency at today's rate;
- how readily each Schengen member issues multiple-entry visas;
- the visa cascade for Turkish citizens.

Numbers like "82%" must come from a source we can name, not from memory or blogs.

## Decision
- **Daily rate:** the ECB reference rates we already fetch for trip spending (`/api/rates`, kept for offline use). The line shows the smallest round amount (1, 10, 100, 1000) worth at least 1 in the home currency, e.g. "¥10 = ₺3,18", with the rate's date. Currencies the ECB does not publish get no line.
- **Schengen numbers:**
  - Source: the European Commission's "Visa statistics for consulates", the latest published year (2024).
  - Scope: only the rows for consulates in Türkiye, summed per member (`packages/core/src/countries/schengen-visa-stats.ts`).
  - Shown: the multiple-entry share of visas issued and the not-issued rate as the Commission computes it, with the number of applications and a link to the source.
  - Reuse: allowed under the Commission's reuse policy (Decision 2011/833/EU, CC BY 4.0), which requires naming the source.
  - Iceland and Liechtenstein have no consulate in Türkiye, so they show no numbers. Bulgaria and Romania cover April–December 2024.
- **Cascade:**
  - The wording follows the EU Delegation to Türkiye's announcement of 15 July 2025:
    - the first visa covers the trip, the second can be a six-month visa;
    - after two visas used lawfully within three years, a one-year visa;
    - then three- and five-year visas.
  - It is shown on every Schengen member's page, linked to the source.
  - Third-party summaries disagreed on the steps, so only the official text is used.
- Every Schengen member's visa tile says "Schengen vizesi gerekir" for a Turkish passport, with the foreign ministry link.

## Consequences
- The numbers age. When the Commission publishes a new year, update the numbers, `year` and `checked` together; the test pins Greece and Germany to the published values.
- The statistics count consulates in Türkiye, not nationality. That is the closest public measure for Turkish applicants, and the label says "Türkiye".
