# Zenodo record: fields to paste (manual upload)

If you publish through the GitHub integration these fields come from `.zenodo.json` and you do not need this file.

**Resource type:** Software

**Title:** FomiteLab: sample-size planning and interpretation for contamination surveys in which almost every sample is positive

**Version:** 0.5.0

**Publication date:** 2026-10-31

**Creators:** Lâm, Kiến Thành (Faculty of Medical Technology, Van Lang University, Ho Chi Minh City, Vietnam); add the other authors in the manuscript's order, with ORCID iDs if available.

**Description** (HTML is accepted):

> FomiteLab is a free, open-source web tool for planning and interpreting surveys of microbial contamination on everyday objects when almost every sample is positive. It runs entirely in the browser; no data leave the user's computer.
>
> In such surveys, a yes/no comparison between groups has little power, and counts that stop at a top category (for example more than 300 colonies) lose further information. FomiteLab models each sample's true contamination load as a normal latent variable observed through colony-count categories, calibrated from two proportions (samples with no growth; samples in the top category). Its "Plan a study" workflow compares the power and the required sample size of binary, four-category, extended ordinal and uncensored outcomes and writes a protocol paragraph. Its "Interpret results" workflow takes counts for each comparison and reports Wilson intervals, the Newcombe interval for the risk difference, Fisher's exact test and the smallest difference the design could detect with 80% power, with text for a results section.
>
> This record contains the application source (JavaScript, React), the built single-file page, a test suite that compares the statistical routines with SciPy and with published values, the Python scripts used for the simulation analyses of the accompanying manuscript, and the aggregate example counts from a published survey of 98 reusable water bottles (Le et al., 2026). The normal latent-load assumption and the weak external check against one published survey are stated limits. FomiteLab is a planning and reporting aid, not a risk-assessment model.
>
> Run it by opening dist/index.html in a browser; the address dist/index.html#exhibits recomputes the tables and figures of the manuscript. See README.md and DEPLOY.md.

**Keywords:** contamination; fomites; ceiling effect; censored data; statistical power; sample size; ordinal outcome; exposure assessment; open-source software

**License:** MIT License

**Language:** English

**Related identifiers** (add when available):
- Is supplement to: the DOI of the accompanying article (resource type: Publication, Article)
- Cites: 10.38148/JHDS.103E.SKPT26-121_E (Le et al., 2026; Publication, Article)
- Is identical to / is referenced by: the GitHub repository URL (resource type: Software)

**Funding:** none declared; add if applicable.

**Additional notes:** Developed with the assistance of a large language model (Claude, Anthropic); the authors reviewed and tested the output.

**Files:** upload `fomitelab-v0.5.0.zip` (repository without `node_modules`).

**Access:** Open access.

**Suggested citation:** Lâm KT, et al. FomiteLab v0.5.0 [software]. Zenodo; 2026. doi:<version DOI>.
