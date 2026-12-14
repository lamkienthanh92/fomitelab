# Publishing an update: GitHub, Netlify and Zenodo

FomiteLab is already published: the repository https://github.com/lamkienthanh92/fomitelab, the site https://fomitelab.netlify.app and the Zenodo record (all versions: 10.5281/zenodo.23849682). These steps publish a new version over them.

## 0. Check
```bash
npm install && npm test && npm run build
```
All 41 checks should pass. `dist/index.html` is committed, so the site needs no build step.

## 1. GitHub
With git, from this folder (the folder replaces the repository's contents):
```bash
git clone https://github.com/lamkienthanh92/fomitelab.git ../fomitelab-repo
# copy everything in this folder into ../fomitelab-repo, replacing files, then:
cd ../fomitelab-repo
git rm --quiet --ignore-unmatch src/fonts/Lora-subset.woff
git add -A
git commit -m "FomiteLab v0.6.0"
git tag v0.6.0
git push origin main --tags
```
Without git: on the repository page, Add file > Upload files, drag the contents of this folder (not the folder itself), and commit. Delete in the web interface any file that no longer exists here (for example `src/fonts/Lora-subset.woff`, now `FomiteLabSerif-subset.woff`).

Do **not** create a GitHub release while the Zenodo GitHub integration is switched on for this repository: it would create a second Zenodo record with a different concept DOI. The Zenodo record is updated by hand (step 3).

## 2. Netlify
Log in at https://app.netlify.com, open the site `fomitelab`, go to Deploys, and drag the **`dist` folder** (or the folder inside `fomitelab-netlify-dist-v0_6_0.zip`) onto the box "Drag and drop your site output folder here". The folder must contain `index.html` and `_headers`. The address stays the same. Do not use app.netlify.com/drop for an update: it creates a new site with a new address.

If the site is linked to GitHub instead, the push in step 1 deploys it (publish directory `dist`, no build command, as in `netlify.toml`).

## 3. Zenodo
Open the record, choose **New version**, replace the file with `fomitelab-v0_6_0.zip`, and fill in the fields from `ZENODO_DESCRIPTION.md`. Publish. The new version gets its own DOI; the all-versions DOI cited in the manuscript points to it automatically.

## Notes
- If the CDN is blocked in your institution, use `npm run build:offline` and deploy `dist/index.offline.html` with `dist/vendor/`.
- `npm run figures` regenerates the paper's figures with the artwork hidden (`?noart`).
- Keep `analysis/lvm/LVM_PROTOCOL.md` unchanged if you want the hash check in `analysis/lvm/run_lvm.py` to pass.
