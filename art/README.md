# Interface artwork

The icons and illustrations of the web interface were generated with Google Gemini (image generation, December 2026) from the prompts in `PROMPTS.md`, as three sheets (`sources/`). `tools/slice_art.py` cuts them into the files in `src/art/` (icons: 96 × 96 px WebP on a rounded tile; illustrations: WebP with a transparent background), and `build.js` embeds them in `dist/index.html`. `contact_sheet.png` shows every file on a light and a dark background.

The artwork is decorative. It carries no data and no result. Opening the page with `?noart` (for example `dist/index.html?noart#plan`) hides it and restores the plain layout. `tools/export_figures.js` uses this mode, so the figures and screenshots of the accompanying paper contain no generated artwork; they are pixel-identical to the screenshots made before the artwork was added.

| File | Used for |
| --- | --- |
| `plan-study`, `interpret-results` | the two tabs |
| `counts-look`, `difference-matters`, `paste-counts`, `ordered-compare` | step and card headings |
| `category-bounds`, `delta-to-shift`, `latent-load`, `ceiling`, `exposure`, `method-checked` | expandable sections |
| `power-curve`, `write-protocol` | result headings |
| `outcome-*` | the five outcomes next to the power bars |
| `reading-*` | key to the three readings under the comparison table |
| `checks-passed`, `warning` | verdict panel and footer |
| `near-ceiling` | note on comparisons above 95% contamination |
| `reproduce-paper` | link to the page that reproduces the paper |
| `ill-start` | introduction (can be hidden; remembered in the browser) |
| `ill-paste`, `ill-dilution`, `ill-saturation`, `ill-paper`, `ill-error` | Interpret page, category bounds, the ceiling explanation, the reproduction page, error messages |
| `dilution-series`, `swab-bottle` | not used yet |

The artwork is released with the rest of the repository under the MIT licence.
