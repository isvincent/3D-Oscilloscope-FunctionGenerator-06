// 打包：把 src/ 的程式（含 Three.js、GSAP）打包成單一 index.html，並產生 sw.js
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import crypto from 'node:crypto';

const r = await esbuild.build({
  entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife',
  target: 'es2020', write: false, legalComments: 'none',
});
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = fs.readFileSync('src/template.html', 'utf8').replace('/*__APP__*/', () => js);
fs.writeFileSync('index.html', html);

const version = crypto.createHash('sha256').update(html).digest('hex').slice(0, 10);
fs.writeFileSync('sw.js', fs.readFileSync('src/sw.template.js', 'utf8').replace('__VERSION__', version));

console.log(`✓ index.html  ${(html.length / 1024).toFixed(0)} KB`);
console.log(`✓ sw.js       快取版本 signal-lab-${version}`);
