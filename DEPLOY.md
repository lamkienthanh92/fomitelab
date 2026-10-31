# Publishing FomiteLab: GitHub, Netlify and Zenodo

Do the steps in this order. The Zenodo DOI is created when you publish a GitHub release, so GitHub comes first.

## 0. Before you start
1. Open `LICENSE`, `CITATION.cff` and `.zenodo.json`. Check the author list (add co-authors, in the manuscript's order) and the licence holder. The files list one author only.
2. Run `npm install && npm test && npm run build`. All checks should pass.

## 1. GitHub
1. Create a new **public** repository named `fomitelab` (no README, no licence; the folder already has them).
2. In this folder:
   ```bash
   git init -b main
   git add .
   git commit -m "FomiteLab v0.5.0"
   git remote add origin https://github.com/<owner>/fomitelab.git
   git push -u origin main
   ```
3. Do not create the release yet.

## 2. Zenodo (connect the repository first)
1. Sign in at https://zenodo.org with your GitHub account.
2. Open Account > GitHub, find `fomitelab` and switch it **on**.
3. Optional dry run: repeat at https://sandbox.zenodo.org to test the metadata without creating a real DOI.
4. On GitHub, create a release: tag `v0.5.0`, title `FomiteLab v0.5.0`, description from `CHANGELOG.md`.
5. After a few minutes the record appears under Zenodo > Upload. Zenodo reads `.zenodo.json` (it takes priority over `CITATION.cff`).
6. Check the record. You can edit its metadata afterwards; the files cannot be changed (publish a new release instead).
7. Zenodo gives two DOIs: the **concept DOI** (always the latest version) and the **version DOI** (this release). Cite the version DOI in the manuscript.

**Manual alternative:** on Zenodo choose New upload, drag `fomitelab-v0.5.0.zip`, and copy the fields from `ZENODO_DESCRIPTION.md`.

## 3. Netlify
Two options.

- **Drag and drop (fastest):** go to https://app.netlify.com/drop and drop the `dist` folder (or unzip `fomitelab-netlify-dist.zip` and drop that folder). The `_headers` file inside sets security headers.
- **From GitHub (updates on every push):** Add new site > Import an existing project > GitHub > `fomitelab`. Leave the build command empty and set the publish directory to `dist` (already in `netlify.toml`).

Then rename the site under Site configuration > Change site name. HTTPS is automatic.

## 4. After you have the DOI and the address
1. Add the DOI badge and the live address to `README.md`; uncomment `repository-code`, `url` and `identifiers` in `CITATION.cff`; commit and push (this does not require a new release).
2. Update the manuscript:
   - Data availability: "FomiteLab v0.5.0 is available at <Netlify address>. The source code, the page that regenerates every table and figure, and the simulation scripts are archived at Zenodo (<version DOI>) under the MIT licence; the repository is <GitHub address>."
   - Reference [29]: Authors, 2026. FomiteLab v0.5.0 [software]. Zenodo. <version DOI>.
   - Cover letter: replace "[DOI to be added]".
3. Tell journal editors the same DOI in the submission form (Data statement).

## Notes
- If the CDN is blocked in your institution, use `npm run build:offline` and deploy `dist/index.offline.html` with `dist/vendor/`.
- A new release creates a new version DOI under the same concept DOI.
- Keep `LVM_PROTOCOL.md` unchanged if you want the hash check in `analysis/lvm/run_lvm.py` to pass.
