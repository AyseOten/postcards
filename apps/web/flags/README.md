# Flags

`scripts/copy-flags.mjs` copies the 4:3 SVG flags from the `flag-icons` package (MIT,
github.com/lipis/flag-icons) into `public/flags/` after `pnpm install` (postinstall) and again as part of `dev` and `build` (pnpm does not run `pre*` scripts). If a file is still missing, `Flag` shows the two-letter code instead of an empty box. Only the flags shown
on screen are downloaded by the browser. `public/flags/` is generated and not committed.

Flags `flag-icons` does not have are drawn here and copied too:

- `xn.svg` – Northern Cyprus (our own code, ADR 0005). A plain drawing of the flag's shapes.
