# The print background's asset

`public/print/skyline.png` is the homepage skyline taken once from the hero's own field shader (`components/skyline/shaders.ts`) and turned into ink density for the Print pages' halftone (`components/paper/background.tsx`, DESIGN.md §4). Regenerate it only when the hero's shapes change.

- `print-field.mjs` renders the field pass in headless Chromium through the dev-only route `app/preview/print-field` (deleted with the style tile; restore it from commit 0ad0db7 to regenerate, and make `/preview/print-field` public in `lib/supabase/proxy.ts` while you do) and splits it into exact layer coverages (sky, palms, hills, Dish, paving, mosaic, buildings) by rendering matte passes.
- `print-master.mjs` builds the master asset from those passes: a 1024 × 182 RGB PNG at 320 texels per scene unit, covering x −1.6..1.6 from the church's centre line and y −0.10..0.47 up from its foot. R is ink density (a dot's radius over half the pitch): building ink follows the night scene's brightness (lit stone and glass get more ink), palms and the Dish print at 0.7, the hills at 0.12, and the sky is empty. G is the mosaic's coverage, so the runtime can vary tessera sizes.
- `print-lib.mjs`: the PNG encoder (no colour chunks), the capture helper and contact sheets.

Run it with `npm run dev` on port 3000, from this folder:

```bash
PLAYWRIGHT=/path/to/node_modules/playwright/index.mjs TPU=320 node print-master.mjs
cp print-out/master/skyline-print-night-320.png ../../public/print/skyline.png
```

Playwright isn't a project dependency: point `PLAYWRIGHT` at any install's `index.mjs`, and launch headless Chromium only. Never decode the asset through an RGBA path that premultiplies alpha. It has no alpha, so `createImageBitmap(blob, { colorSpaceConversion: "none", premultiplyAlpha: "none" })` reads it byte for byte.
