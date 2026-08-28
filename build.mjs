/* Compila app.ts y genera además una versión de un solo archivo.
   Uso:  node build.mjs        (requiere: npm i -g typescript) */
import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

execSync('tsc -p tsconfig.json', { stdio: 'inherit' });

const html = readFileSync('index.html', 'utf8');
const css = readFileSync('styles.css', 'utf8');
const js = readFileSync('app.js', 'utf8');

const out = html
  .replace('<link rel="stylesheet" href="styles.css">', `<style>\n${css}\n</style>`)
  .replace('<script src="app.js"></script>', `<script>\n${js}\n</script>`);

writeFileSync('mi-kit-productividad.html', out);
console.log(`Listo: app.js y mi-kit-productividad.html (${(out.length / 1024).toFixed(0)} KB)`);
