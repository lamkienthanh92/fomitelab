// Builds dist/index.html (one self-contained page).  --offline also copies React into dist/vendor and writes dist/index.offline.html.
const fs = require('fs'), path = require('path'), esbuild = require('esbuild');
const pkg = require('./package.json');
const font = fs.readFileSync(path.join(__dirname, 'src/fonts/Lora-subset.woff')).toString('base64');
const fontCss = `@font-face{font-family:"Lora";src:url(data:font/woff;base64,${font}) format("woff");font-weight:400 700;font-style:normal;font-display:swap}`;
const read = p => fs.readFileSync(path.join(__dirname, p), 'utf8');
const app = esbuild.transformSync(read('src/app.jsx'), { loader: 'jsx', jsxFactory: 'React.createElement', jsxFragment: 'React.Fragment', format: 'iife', minify: true, target: 'es2018' }).code;
const page = (reactSrc, domSrc) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>FomiteLab: sample size and interpretation for contamination surveys</title>
<meta name="description" content="FomiteLab ${pkg.version}: plan sample sizes and interpret comparisons in contamination surveys where almost every sample is positive.">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ctext y='.9em' font-size='90'%3E%F0%9F%A7%AB%3C/text%3E%3C/svg%3E">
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
