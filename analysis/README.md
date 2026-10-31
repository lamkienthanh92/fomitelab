# Analysis scripts

Python scripts for the offline analyses of the manuscript. They are not needed to use the web tool. Tested with Python 3, NumPy 2.4.4 and SciPy 1.17.1. Run each script from this folder (the `lvm/` and `mechanistic/` scripts from their own folders); results are written to `results/` (or next to the script for the older folders). Random seeds are fixed; results can differ in the last digits across library versions.

| Script | What it does | Output | Used in the manuscript |
| --- | --- | --- | --- |
| `core.py` | Shared simulation engine (same tests as the tool) and alternative latent distributions | — | — |
| `robustness.py` | Power and required sample size under normal, truncated, skew-normal and zero-inflated latent loads calibrated to the same two proportions | `results/robustness.json` | Table 2 (rows 2–5) |
| `sensitivity.py` | Power over 400 draws from the calibration posterior, with paired comparisons (supersedes `lvm/run_extra.py`) | `results/sensitivity.json` | Section 3.4, Table S5 |
| `prevalence.py` | Power by baseline prevalence of any growth, with extension above or below the counting range | `results/prevalence.json` | Section 3.4, Table S6 |
| `exposure_precision.py` | Precision of the density input by counting scheme (independent check of the tool) | `results/exposure_precision.json` | Table 3 (with the tool) |
| `cross_check.py` | Independent checks of the tool's numbers in `../data/exhibits.json` | `results/cross_check.json` | Section 2.8 |
| `lvm/run_lvm.py` | Protocol-locked analysis: calibration posterior, out-of-sample check (V1) and coverage of intervals near the ceiling (V2) | `lvm/lvm_results.json` | Section 3.7, Table S3 |
| `lvm/run_extra.py` | Earlier log-score comparison and sensitivity (16–40 draws); kept for the record | `lvm/lvm_extra.json` | not used (superseded) |
| `mechanistic/` | Mechanistic colonisation model explored first and **not used** for the conclusions (failed two of seven prespecified checks) | `mechanistic/*.json` | Note S2 |

`lvm/LVM_PROTOCOL.md` is the protocol written before the latent-model analyses (in Vietnamese; its SHA-256 hash is checked by `run_lvm.py`, so do not edit it). `lvm/LVM_PROTOCOL_EN.md` and `mechanistic/PROTOCOL_EN.md` are English translations. The protocols were not publicly registered.

Numbers produced by the web tool (Tables 1, 3 and 4, row 1 of Table 2, Figures 1–3, the Cliff's delta conversions and the out-of-sample check) come from `../data/exhibits.json`, written by `node ../tools/exhibits.js`, which runs the same code as the tool's `#exhibits` page.
