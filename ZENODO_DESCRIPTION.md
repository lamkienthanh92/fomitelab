# Zenodo: new version 0.6.0 of the existing record

The record already exists (version 0.5.0, DOI 10.5281/zenodo.23849683; all versions, DOI 10.5281/zenodo.23849682). Open it, choose **New version**, and change only what is listed here. Everything else (creators, licence, keywords) is carried over from 0.5.0.

**Files:** remove the 0.5.0 zip and upload `fomitelab-v0_6_0.zip`.

**Version:** 0.6.0

**Publication date:** the day you publish (2026-12-14 if you publish today).

**Creators (check):** Lam, Thanh Kien (ORCID 0009-0003-5878-9278); Nguyen, Son Minh. Affiliation of both: Faculty of Medical Technology, Van Lang University, Ho Chi Minh City, Vietnam.

**Description** (replace the old text):

> FomiteLab is a free, open-source web tool for planning and interpreting surveys of microbial contamination on everyday objects when almost every sample is positive. It runs entirely in the browser; no data leave the user's computer. Live app: https://fomitelab.netlify.app.
>
> It models each sample's true contamination load as a normal latent variable observed through colony-count categories, calibrated from two proportions (samples with no growth, samples in the top category) or by maximum likelihood from counts in every category, with a joint Dirichlet posterior for calibration uncertainty. It compares the power and the required sample size of binary, four-category, extended ordinal and uncensored outcomes (equal or unequal groups) and writes a protocol paragraph. For completed comparisons it reports risk differences with Newcombe intervals and Fisher's exact test, reads each comparison against a user-specified margin of practical importance (difference detected, no difference beyond the margin, or inconclusive), and reports the smallest difference the design could detect with 80% power. Two groups recorded on ordered categories can be compared with Cliff's delta, the Mann–Whitney test and a maximum-likelihood latent shift.
>
> Version 0.6.0 accompanies the revised manuscript. The record contains the application source, the built single-file page, 41 automated checks against SciPy, an independent Python implementation and published values, the Python scripts and results of the simulation analyses, and the aggregate example counts from a published survey of 98 reusable water bottles (Le et al., 2026). The decorative interface artwork was generated with Google Gemini (prompts included) and is not used in any figure of the paper. FomiteLab is a planning and reporting aid, not a risk-assessment model.
>
> Run it by opening dist/index.html in a browser; dist/index.html#exhibits recomputes the tool-generated tables and figures of the manuscript. See README.md.

**Related works** (add if missing):
- Is supplement to: https://github.com/lamkienthanh92/fomitelab (URL; resource type Software)
- References: 10.38148/JHDS.103E.SKPT26-121_E (DOI; resource type Publication / Journal article)
- Later, when the paper is published: Is supplement to: the article's DOI (resource type Publication / Journal article)

**Additional notes:** Code and documentation were written with the assistance of a large language model (Claude, Anthropic); the decorative interface artwork was generated with Google Gemini. The authors reviewed and tested the output.

**Funding:** none.

After publishing, the new version gets its own DOI. The manuscript cites the all-versions DOI (10.5281/zenodo.23849682), which resolves to the latest version, so nothing in the manuscript has to change.
