# 0019 – SVG flags instead of emoji

- **Status:** accepted
- **Date:** 2026-12-05

## Context

Flags were regional-indicator emoji. Windows does not draw flag emoji; it shows two letters, such as "TR". Many people open the web app on Windows.

## Decision

- Use the 4:3 SVG flags from **flag-icons 7.6.0** (github.com/lipis/flag-icons).
  - **License: MIT**, © 2013 Panayiotis Lipiridis. Checked in the package's LICENSE file on 2026-12-05.
  - The flag designs themselves are national symbols and are not covered by copyright.
- `apps/web/scripts/copy-flags.mjs` copies them to `public/flags/` as part of `dev` and `build`. The folder is generated and git-ignored.
  - Flags are static files (`<img loading="lazy">`), so the browser downloads only the flags on screen, a few KB each. Nothing is added to the JavaScript bundle.
- Flags flag-icons does not have are drawn in `apps/web/flags/`: today only **Northern Cyprus (`xn`)**, our own code (ADR 0005), as a plain drawing of the flag's shapes.
- A test checks that every markable place has a flag.
- Flags are decorative (`alt=""`); the country name is always next to them.

## Consequences

- The same flags on every system.
- `flag-icons` is a dev dependency of `apps/web`, used only by the copy script and the test.
