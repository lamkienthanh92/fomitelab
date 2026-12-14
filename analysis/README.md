# Analysis scripts

Python scripts for the offline analyses of the manuscript (revised version, FomiteLab v0.6.0). Scripts write to `results/`, or to the folder named in the environment variable `OUT`. They are not needed to use the web tool. Tested with Python 3, NumPy 2.4.4 and SciPy 1.17.1. Run each script from this folder (the `lvm/` and `mechanistic/` scripts from their own folders); results are written to `results/` (or next to the script for the older folders). Random seeds are fixed; results can differ in the last digits across library versions.

| Script | What it does | Output | Used in the manuscript |
| --- | --- | --- | --- |
| `core.py` | Shared simulation engine (same tests as the tool) and alternative latent distributions | — | — |
| `robustness.py` | Power and required sample size under normal, truncated, skew-normal and zero-inflated latent loads calibrated to the same two proportions | `results/robustness.json` | Table 3 (rows 2–5) |
| `sensitivity.py` | Power over 400 draws from the joint (Dirichlet) calibration posterior, with paired comparisons (supersedes `lvm/run_extra.py`) | `results/sensitivity.json` | Section 3.4, Table S5 |
| `bias.py` | Bias and RMSE of the median, 95th percentile and arithmetic-mean density when the normal model is fitted to data from five distributions under three counting schemes | `results/bias.json` | Section 3.5, Table 4 |
| `zeros.py` | Uncensored outcome with different log loads for samples without growth | `results/zeros.json` | Section 3.4, Table S8 |
| `group_fit.py` | Fit of the model to each group's four categories (common SD): shift with profile CI, likelihood-ratio test, goodness of fit with bootstrap p, equal-SD test; checks the counts against the published Cliff's deltas | `results/group_fit.json` | Section 3.2, Table S11 |
| `model_test.py` | Model-based (ordered-probit likelihood-ratio) test versus Mann–Whitney on the same simulated data; resumes if interrupted | `results/model_test.json` | Section 3.4, Table S10 |
| `prevalence.py` | Power by baseline prevalence of any growth, with extension above or below the counting range | `results/prevalence.json` | Section 3.4, Table S6 |
| (cell) calibration checks | Four-category fit, goodness of fit and joint Dirichlet interval for the SD, independent of the tool | `results/calibration_r1.json` | Table 1, Section 3.1 |
| `exposure_precision.py` | Large-sample precision of the density input by counting scheme (independent check of the tool) | `results/exposure_precision.json` | Section 3.5 |
| `cross_check.py` | Independent checks of the tool's numbers in `../data/exhibits.json` | `results/cross_check.json` | Section 2.8 |
| `lvm/run_lvm.py` | Protocol-locked analysis: calibration posterior, internal consistency check (V1) and coverage of intervals near the ceiling (V2) | `lvm/lvm_results.json` | Section 3.7, Table S3 |
| `lvm/run_extra.py` | Earlier log-score comparison and sensitivity (16–40 draws); kept for the record | `lvm/lvm_extra.json` | not used (superseded) |
| `mechanistic/` | Mechanistic colonisation model explored first and **not used** for the conclusions (failed two of seven prespecified checks) | `mechanistic/*.json` | Note S2 |

`lvm/LVM_PROTOCOL.md` is the protocol written before the latent-model analyses (in Vietnamese; its SHA-256 hash is checked by `run_lvm.py`, so do not edit it). `lvm/LVM_PROTOCOL_EN.md` and `mechanistic/PROTOCOL_EN.md` are English translations. The protocols were not publicly registered.

Numbers produced by the web tool (Tables 1, 2 and 5, row 1 of Table 3, Figures 1–3, the Cliff's delta conversions and the internal consistency check) come from `../data/exhibits.json`, written by `node ../tools/exhibits.js`, which runs the same code as the tool's `#exhibits` page.
