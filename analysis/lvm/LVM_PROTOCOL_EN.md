# Latent-variable measurement model (LVM): protocol fixed before the analysis was run
English translation of `LVM_PROTOCOL.md` (the Vietnamese original is the reference version; its hash is checked by `run_lvm.py`).

Idea: each bottle has a latent load X (log10 of the potential number of colonies on the swab), X ~ Normal(mu_g, sigma), with a common sigma. Observation = X cut at the thresholds t0 = 0 (>= 1 colony), t1 = 2.0 (> 100), t2 = log10(300.5) = 2.478 (> 300). No other biological assumption.

## Calibration (the published survey data may be used because this is a measurement model, not a mechanistic model)
Only four published aggregate figures are used: no growth 2/98 and density > 300 in 80/98 (two thresholds -> mu, sigma).
Group structure: the proportion with density > 300 by group (scratched/worn 55/64, new 25/34; non-daily washing 36/40, daily 44/58) -> mu_g for each group.

## Prespecified checks (out of sample: they use a DIFFERENT threshold of the same latent variable)
V1. Use mu_g calibrated from the proportion with density > 300 to predict the number of contaminated bottles (threshold t0) in the four groups: 64/64, 32/34, 40/40, 56/58. Pass if the observed number lies within the 95% posterior predictive interval (including calibration and binomial uncertainty) in ALL four groups.
V2. (Algorithmic) Coverage of the intervals used in the app (Wilson for one proportion; Newcombe for the RD) when proportions are near 98%: pass if the nominal 95% coverage lies within [0.93, 0.97] in every simulated configuration, or the configurations that fail are stated.

## Exploratory (no pass/fail criterion)
Power of the binary outcome, the 4-level ordinal outcome, the extended 7-level ordinal outcome (adding levels > 3,000, > 30,000 and > 300,000 colonies) and the continuous (uncensored) outcome, by standardised effect delta (sigma units), for n per group = 49 and 150, and by baseline contamination prevalence.
Assumption to be stated: the normal distribution of the latent variable determines the shape of the tail above the 300 threshold (not observed); every conclusion about the extended or continuous outcomes is conditional on this assumption.

## Note added in version 0.5 (not part of the original protocol)
The comparison of log scores with a constant model, the robustness analyses with non-normal latent distributions, the calibration sensitivity with 400 draws and the precision of the density input were added after this protocol and are reported as post hoc or exploratory.
