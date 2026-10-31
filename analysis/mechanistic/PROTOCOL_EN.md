# In silico protocol (fixed before running)
English translation of `PROTOCOL.md`.

Model: kinetics of contamination, growth, biofilm and washing on the inner surface of a water bottle, plus a sampling model (swab, three media, density categories 0 / 1–100 / 101–300 / > 300).
Priors: `model_spec.py` (source S = derived from published studies, A = assumption). Parameters are not adjusted after seeing results.

## Acceptance criteria (Stage 1: prior prediction, run once)
Convention: "95% PPI" = central 95% of the prior predictive distribution (3,000 parameter sets, each simulating a group of 98 bottles with the covariate distribution of the published survey).
- C1: observed overall contamination (96/98) within the 95% PPI.
- C2: observed proportion with density > 300 (80/98) within the 95% PPI.
- C3: observed proportion with fungi (46/98) within the 95% PPI.
- C4: observed proportion with Gram-negative growth (72/98) within the 95% PPI.
- C5: number of factors with p < 0.05 (Fisher, binary) among 10: observed 0; pass if the predicted P(count = 0) >= 0.05.
- C6: predicted (median) Cliff's delta within the observed 95% CI: scratched/worn vs new [-0.037, 0.319]; non-daily vs daily washing [0.006, 0.294].
- C7 (external check, BCIT 2018): 29 stainless-steel bottles, washed <= 1 day ago (n ~ 14) vs 1–30 days (n ~ 15), t test on log CFU not significant. Pass if the model gives P(not significant at 0.05) >= 0.05.

Not used for checking: the data of Hariharan 2024 (already used to set the priors r_ss, m_pet_r, L_ref).
Limitations stated in advance: (i) the absolute scale of the load (logK, rho) is not identifiable from the literature, so C1–C4 are weak feasibility checks; (ii) the directions of the effects of scratches, PET and sugary drinks are built in as positive, so C6 checks only magnitude, not direction.

## Stage 2 (exploratory, only after Stage 1, labelled post hoc/exploratory)
Sensitivity analysis (PRCC), intervention scenarios, predicted binary versus ordinal power; if needed, ABC calibration on the marginals and out-of-sample checks on conditional outcomes.
