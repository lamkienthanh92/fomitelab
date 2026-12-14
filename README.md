# FomiteLab

Sample-size planning and interpretation for contamination surveys in which almost every sample is positive.

FomiteLab is a single-page web tool that runs entirely in your browser. No data are sent anywhere.

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.23849682.svg)](https://doi.org/10.5281/zenodo.23849682)

**Live app:** https://fomitelab.netlify.app  
**Archive and DOI:** https://doi.org/10.5281/zenodo.23849682 (all versions; resolves to the latest). Version 0.5.0, used for the original submission of the accompanying paper: https://doi.org/10.5281/zenodo.23849683

## What problem does it address?

In surveys of microbial contamination on everyday objects (water bottles, phones, desks) it is common to find that more than 95% of samples are positive and that most colony counts sit in a top category such as "more than 300 colonies". A yes/no comparison between groups then has almost no power, and "no significant difference" is easily misread as "no association". FomiteLab models this explicitly and answers two practical questions.

1. **Plan a study.** Given the proportion of samples with no growth and the proportion in the top category (from a pilot or a published study), or the counts in every category, how many samples per group are needed for 80% power if the outcome is yes/no (any growth, or top category versus the rest), the original ordered categories, extended categories (adds counts above 3,000, 30,000 and 300,000 colonies) or an uncensored count? Differences can be set in log10 units or SD units. The tool also converts a published Cliff's delta into a shift, shows what the counting scheme means for the precision of the density input of an exposure assessment, and writes a paragraph for a protocol.
2. **Interpret results.** Given counts for each comparison, what are the risk difference and its Newcombe interval, the Fisher p value, and the smallest difference that the design could have detected with 80% power? The tool flags comparisons near the ceiling, labels each comparison and writes text for a results section. A second card compares two groups on ordered count categories (Cliff's delta with 95% CI, Mann–Whitney test, latent shift).

## How to use it

- Open `dist/index.html` in a browser, or use the hosted copy. Add `?noart` to the address to hide the decorative artwork.
- Modes are chosen with the two buttons at the top. The address `#results` opens "Interpret results" directly.
- `dist/index.html#exhibits` recomputes every tool-generated number and figure of the accompanying manuscript from the published counts (fixed random seeds; about 30 seconds). `node tools/exhibits.js` produces the same numbers in `data/exhibits.json`.

## Build and test

Requires Node.js 18 or later.

```bash
npm install
npm test            # 41 checks: SciPy, exact power, independent Python values, published values
npm run build       # writes dist/index.html (loads React 18.3.1 from cdnjs)
npm run build:offline   # also writes dist/index.offline.html with React copied to dist/vendor
npm run exhibits    # writes data/exhibits.json
npm run figures     # Figures 1–4 into figures/ (needs Playwright and the offline build)
```

`dist/index.html` is committed, so the site can be deployed without a build step.

## Methods in brief

- **Latent-variable model.** Each sample has a true load X (log10 of the colonies it would yield if all could be counted), normally distributed within a group. Counting categories are thresholds on X. Two proportions (no growth; top category) identify the mean and standard deviation; counts in every category give a maximum-likelihood fit with a goodness-of-fit test.
- **Effect sizes.** A shift in the mean, in log10 or SD units. Cliff's delta on ordered categories is converted with the ties taken into account.
- **Power.** Monte Carlo simulation with Fisher's exact test (the two yes/no outcomes), the Mann-Whitney test (ordered categories) and Welch's test (uncensored), two-sided at 0.05. Required sample sizes use a grid search with bisection and are approximate.
- **Precision.** Expected Fisher information of the interval-censored normal model gives large-sample SEs of the mean, SD, 95th percentile and arithmetic mean.
- **Interpretation.** Wilson intervals, Newcombe hybrid-score interval for the risk difference, Fisher's exact test, and a Monte Carlo smallest detectable difference that does not use the observed effect.
- **Calibration uncertainty.** A joint Dirichlet(0.5, …) posterior on the category proportions (no growth, intermediate categories combined, top category; or every category when counts are entered).

## Limits you should know about

- The model assumes a normal latent load. The part of the distribution above the top category is not observed. In the example, the normal calibration implies implausibly high loads in some samples; truncated, skewed and zero-inflated alternatives (analysis/robustness.py) changed absolute power; the extended categories always beat the four study categories and helped more under them, but the arithmetic-mean density stays dependent on the unobserved tail shape (analysis/bias.py).
- Two proportions leave the standard deviation loosely constrained; the tool shows ranges for this reason.
- Two independent groups only: no clustering, covariates or more than two groups.
- The check against published data (one survey of 98 reusable water bottles) is consistent but weak. See the manuscript.
- FomiteLab is a planning and reporting aid. It is not a risk-assessment model and has not been tested by users other than its authors.

## Repository layout

| Path | Contents |
| --- | --- |
| `src/` | `stats.js` (exact tests and intervals), `lvm.js` (latent model, simulation, conversions, precision), `exhibits.js` (example data and the paper's tool-generated numbers), `app.jsx` (interface), `style.css`, `art/` (icons and illustrations, WebP), `fonts/` (heading font and its licence) |
| `tools/` | `exhibits.js` (writes data/exhibits.json), `export_figures.js` (Figures 1–4), `graphical_abstract.py`, `slice_art.py` (cuts the interface artwork) |
| `art/` | Source sheets, prompts and contact sheet of the interface artwork (see `art/README.md`) |
| `figures/` | Figures 1–4 and the graphical abstract of the manuscript |
| `dist/` | Built page (`index.html`) and Netlify `_headers` |
| `tests/` | `run_tests.js`, SciPy reference files, `make_reference.py` |
| `analysis/` | Python scripts for the offline analyses of the manuscript and their results (see `analysis/README.md`) |
| `data/` | Aggregate example counts from the published survey, and the numbers behind the manuscript's tables |
| `DEPLOY.md` | Steps for GitHub, Zenodo and Netlify |
| `ZENODO_DESCRIPTION.md` | Text and fields to paste into a manual Zenodo deposit |

## Example data

The example uses aggregate figures published by Le TNA, Nguyen TT, Thi QH, Pham NMT, Nguyen MS. Microbial contamination of personal reusable water bottles and associated factors among students. J Health Dev Stud. 2026;10(3E):1-13. doi:10.38148/JHDS.103E.SKPT26-121_E. No individual-level data are included.

## How to cite

Lam TK, Nguyen SM. FomiteLab v0.6.0: sample-size planning and interpretation for contamination surveys in which almost every sample is positive [software]. Zenodo; 2026. https://doi.org/10.5281/zenodo.23849682

GitHub's "Cite this repository" button uses `CITATION.cff`. The DOI above always points to the latest version; the Zenodo record lists a DOI for each version, so cite the one you used.

## Use of AI assistance

A large language model (Claude, Anthropic) assisted with writing code, simulation scripts and documentation. The authors specified the analyses and reviewed and tested the output; the test suite and `analysis/cross_check.py` document what has been checked. The decorative icons and illustrations of the interface were generated with Google Gemini (prompts in `art/PROMPTS.md`); they carry no data and do not appear in the figures of the accompanying paper.

## Licence

MIT (code, documentation and interface artwork). See `LICENSE`. The embedded heading font is derived from Lora and is licensed under the SIL Open Font License 1.1 (`src/fonts/OFL.txt`).
