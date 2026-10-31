# Changelog

## 0.5.0 (2026-11-01)
Corrections
- Cliff's delta reported on a few ordered categories is now converted to a latent shift with the ties taken into account. The previous formula, √2·Φ⁻¹((d + 1)/2), ignores ties and roughly halved the shift (0.25 instead of 0.52 SD for d = 0.141 in the example).
- The extended categories now start exactly at 3,001, 30,001 and 300,001 colonies (log10 3000.5, 30000.5, 300000.5); they previously started at log10 3.5, 4.5 and 5.5.

Interface
- Redesigned interface: inputs and results side by side on wide screens (stacked on phones), power shown as bars against the target with calibration ranges, verdict panel, clearer tables and tags, a brand mark, light and dark themes. Headings use an embedded Latin subset of Lora (SIL Open Font License); no external font requests.

New
- Fifth outcome: yes/no for the top category versus the rest, so that the ordinal outcomes are compared with the best yes/no cut, not only with "any growth".
- Effects can be entered on the log10 scale (0.5, 1 or 2 log10, or custom) as well as in SD units; both are always shown.
- Calibration from counts in every category by maximum likelihood, with a Pearson goodness-of-fit test.
- Converter from a published Cliff's delta (with its interval) to a latent shift.
- Precision of the density input for an exposure assessment: SE of the geometric mean, SD, 95th percentile and arithmetic mean by counting scheme.
- Calibration ranges now use 60 plausible calibrations (middle 95%) and report how often the extended categories beat the current ones.
- Interpret results: warning when both groups are above 95% contaminated; new card comparing two groups on ordered categories (Cliff's delta with a DeLong-type 95% CI, Mann–Whitney test, latent shift).
- Extra category bounds may lie below the lowest bound, to model a lower detection limit when most samples have no growth.
- Power simulation about ten times faster (Mann–Whitney test from category counts, identical p values).
- `#exhibits` recomputes every tool-generated number of the paper with the shared code in `src/exhibits.js`; `node tools/exhibits.js` gives identical output.
- `tools/export_figures.js` exports Figures 1–3 (SVG, PDF) and the Figure 4 screenshots; `tools/graphical_abstract.py` draws the graphical abstract.
- Offline analyses: alternative latent distributions (`analysis/robustness.py`), calibration sensitivity with paired comparisons (`analysis/sensitivity.py`, supersedes `lvm/run_extra.py`), prevalence scenario (`analysis/prevalence.py`), extended precision (`analysis/exposure_precision.py`) and independent cross-checks of the tool (`analysis/cross_check.py`).
- Test suite extended to 33 checks.

## 0.4.0 (2026-10-31)
- Two workflows, "Plan a study" and "Interpret results", each producing copy-ready English text.
- Latent-variable calibration from two proportions; power and required sample size for binary, four-category, extended and uncensored outcomes.
- Interpretation of existing comparisons: Wilson intervals, Newcombe risk-difference interval, Fisher's exact test, smallest detectable difference at 80% power.
- `#exhibits` page and test suite comparing the statistical routines with SciPy and with published values.
