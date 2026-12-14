// Builds dist/index.html (one self-contained page).  --offline also copies React into dist/vendor and writes dist/index.offline.html.
const fs = require('fs'), path = require('path'), esbuild = require('esbuild');
const pkg = require('./package.json');
const font = fs.readFileSync(path.join(__dirname, 'src/fonts/FomiteLabSerif-subset.woff')).toString('base64');
const fontCss = `@font-face{font-family:"FomiteLab Serif";src:url(data:font/woff;base64,${font}) format("woff");font-weight:400 700;font-style:normal;font-display:swap}`;
const read = p => fs.readFileSync(path.join(__dirname, p), 'utf8');
const app = esbuild.transformSync(read('src/app.jsx'), { loader: 'jsx', jsxFactory: 'React.createElement', jsxFragment: 'React.Fragment', format: 'iife', minify: true, target: 'es2018' }).code;
// Interface artwork (src/art/*.webp, cut by tools/slice_art.py) is embedded so the page stays one self-contained file.
const artDir = path.join(__dirname, 'src/art');
const art = Object.fromEntries(fs.readdirSync(artDir).filter(f => f.endsWith('.webp')).sort().map(f => [f.slice(0, -5), 'data:image/webp;base64,' + fs.readFileSync(path.join(artDir, f)).toString('base64')]));
const src = read('src/app.jsx'), used = new Set([...src.matchAll(/\bn="([a-z0-9-]+)"/g), ...src.matchAll(/\bi="([a-z0-9-]+)"/g), ...src.matchAll(/'((?:outcome|reading|ill)-[a-z-]+|checks-passed|warning)'/g)].map(m => m[1]));
const missing = [...used].filter(k => !art[k]);
if (missing.length) { console.error('missing artwork: ' + missing.join(', ')); process.exit(1); }
const favicon = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 44 44'><circle cx='22' cy='22' r='20' fill='#ffffff' stroke='#125069' stroke-width='3.2'/><circle cx='22' cy='22' r='15.6' fill='#eef3f4' stroke='#9fb3b9' stroke-width='1'/><circle cx='15.5' cy='15.5' r='3.2' fill='#9E7A38'/><circle cx='28.5' cy='24.5' r='4' fill='#9E7A38'/><circle cx='19' cy='28.5' r='3' fill='#125069'/><circle cx='27.5' cy='14' r='2.4' fill='#3A93AF'/></svg>";
const page = (reactSrc, domSrc) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>FomiteLab: sample size and interpretation for contamination surveys</title>
<meta name="description" content="FomiteLab ${pkg.version}: plan sample sizes and interpret comparisons in contamination surveys where almost every sample is positive.">
<meta name="theme-color" content="#125069">
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,${encodeURIComponent(favicon)}">
<style>
${fontCss}
${read('src/style.css')}
</style>
</head>
<body>
<div id="root"></div>
<script src="${reactSrc}"></script>
<script src="${domSrc}"></script>
<script>
window.ART = ${JSON.stringify(art)};
</script>
<script>
${read('src/stats.js')}
</script>
<script>
${read('src/lvm.js')}
</script>
<script>
${read('src/exhibits.js')}
</script>
<script>
${app}
</script>
</body>
</html>
`;
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist/index.html'), page('https://cdnjs.cloudflare.com/ajax/libs/react/18.3.1/umd/react.production.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.3.1/umd/react-dom.production.min.js'));
if (process.argv.includes('--offline')) {
  fs.mkdirSync(path.join(__dirname, 'dist/vendor'), { recursive: true });
  fs.copyFileSync(path.join(__dirname, 'node_modules/react/umd/react.production.min.js'), path.join(__dirname, 'dist/vendor/react.production.min.js'));
  fs.copyFileSync(path.join(__dirname, 'node_modules/react-dom/umd/react-dom.production.min.js'), path.join(__dirname, 'dist/vendor/react-dom.production.min.js'));
  fs.writeFileSync(path.join(__dirname, 'dist/index.offline.html'), page('./vendor/react.production.min.js', './vendor/react-dom.production.min.js'));
}
console.log('built dist/index.html' + (process.argv.includes('--offline') ? ' and dist/index.offline.html' : ''));
