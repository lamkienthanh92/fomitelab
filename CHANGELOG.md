# Changelog

## 0.6.0 (2026-12-14), revision after peer review
Interface
- Illustrated icons and spot illustrations (tabs, step headings, expandable sections, the five outcomes beside the power bars, a key to the three readings, verdict panel, error messages, an introduction that can be hidden, and a header for the reproduction page). The artwork was generated with Google Gemini from the prompts in `art/PROMPTS.md` and cut by `tools/slice_art.py`; it is decorative and embedded in the single page.
- `?noart` hides the artwork and restores the plain layout. `tools/export_figures.js` uses it, so the paper's figures and screenshots contain no generated artwork (they are pixel-identical to those made without it).
- The favicon is now the FomiteLab mark. The embedded Latin subset of Lora is renamed "FomiteLab Serif", because "Lora" is a Reserved Font Name under the SIL Open Font License; the licence text is in `src/fonts/OFL.txt`.

Changes requested by reviewers
- Calibration uncertainty now uses a joint posterior: a Dirichlet(0.5, 0.5, 0.5) prior on (no growth, intermediate categories combined, top category), so that the two calibrating proportions share one denominator. v0.5 drew them independently from Beta posteriors. Ranges in "Plan a study" use the joint posterior (with counts in every category: a Dirichlet posterior over all categories, each draw projected onto the normal model by maximum likelihood).
- "Interpret results" now asks for a margin of practical importance (default ±10 percentage points). A non-significant comparison whose 95% interval lies within the margin is read "No difference beyond ±margin"; otherwise "Inconclusive". The smallest detectable differences are reported as properties of the design, given the group sizes and the reference group's observed rate, and no longer enter the reading. Generated text follows the same rule.
- "Plan a study" accepts unequal group sizes (group B optional); required sizes keep the same ratio.
- The exhibits page adds the maximum-likelihood fit to all four categories of the example survey with observed and fitted frequencies and a goodness-of-fit test, power at the survey's actual group sizes, and Figure 1 panel A shows observed beside fitted shares. The out-of-sample check is described as an internal consistency check and uses the joint posterior.
- New analysis scripts: `analysis/bias.py` (bias of the density input when the normal model is fitted to data from other distributions) and `analysis/zeros.py` (how the uncensored outcome treats samples without growth); `analysis/sensitivity.py` uses the joint posterior.
- Two groups on ordered categories: the shift is also estimated directly by maximum likelihood (ordered-probit model with a common SD), with a 95% profile-likelihood interval and a likelihood-ratio test; shown in the "Compare two groups" card and on the exhibits page for the survey's two ordinal comparisons (category counts from Figure 1B–C of the survey, data/group_counts.json).
- New analysis scripts: `analysis/model_test.py` (model-based versus Mann–Whitney test) and `analysis/group_fit.py` (group-level fit with goodness of fit).
- Test suite extended to 41 checks.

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
