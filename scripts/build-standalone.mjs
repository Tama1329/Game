/**
 * DROPWORKS Zero-Dependency Standalone HTML Bundler
 * Inlines styles/main.css and all ES modules in dependency order into a single
 * self-contained file: dist/dropworks-standalone.html
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const MODULE_ORDER = [
  'src/core/rng.js',
  'src/core/storage.js',
  'src/core/catalog.js',
  'src/core/monetization.js',
  'src/core/i18n.js',
  'src/core/physics.js',
  'src/core/runState.js',
  'src/audio/soundEngine.js',
  'src/render/canvasRenderer.js',
  'src/ui/appController.js',
  'src/main.js'
];

function stripImportsAndExports(code, relPath) {
  // Remove multiline and single-line ES import statements
  let transformed = code
    .replace(/^\s*import\s+[\s\S]*?\s+from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^\s*import\s+['"][^'"]+['"];?\s*$/gm, '');

  // Strip `export ` prefix on declarations (including `export async function`)
  transformed = transformed.replace(
    /^\s*export\s+(async\s+)?(const|let|var|function|class)\s+/gm,
    '$1$2 '
  );

  return `\n  // --- Module: ${relPath} ---\n${transformed}\n`;
}

const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const cssContent = fs.readFileSync(path.join(ROOT, 'styles/main.css'), 'utf8');

let bundledJs = `(function () {\n  'use strict';\n`;
for (const modPath of MODULE_ORDER) {
  const raw = fs.readFileSync(path.join(ROOT, modPath), 'utf8');
  bundledJs += stripImportsAndExports(raw, modPath);
}
bundledJs += `\n})();\n`;

if (/<\/script/i.test(bundledJs)) {
  throw new Error('Bundled JavaScript unexpectedly contains a closing </script tag.');
}

// Use callback replacements so special `$` tokens (`$'`, `$$`, `$&`, `` $` ``)
// inside game strings (e.g., `glyph: '$'`) are preserved verbatim.
const standaloneHtml = indexHtml
  .replace(/<link[^>]*data-external-font="true"[^>]*>\s*/gi, '')
  .replace(/<link[^>]*data-pwa-manifest="true"[^>]*>\s*/gi, '')
  .replace(
    /<link\s+rel="stylesheet"\s+href="\.\/styles\/main\.css"\s*\/?>/,
    () => `<style>\n${cssContent}\n  </style>`
  )
  .replace(
    /<script\s+type="module"\s+src="\.\/src\/main\.js"><\/script>/,
    () => `<script>\n${bundledJs}\n  </script>`
  );

const scriptStart = standaloneHtml.indexOf('<script>');
const scriptEnd = standaloneHtml.lastIndexOf('</script>');
if (scriptStart === -1 || scriptEnd <= scriptStart) {
  throw new Error('Failed to locate inline <script> block in standalone HTML.');
}
const extractedJs = standaloneHtml.slice(scriptStart + '<script>'.length, scriptEnd);
new vm.Script(extractedJs, { filename: 'dropworks-standalone.js' });

const distDir = path.join(ROOT, 'dist');
fs.mkdirSync(distDir, { recursive: true });
const outFile = path.join(distDir, 'dropworks-standalone.html');
fs.writeFileSync(outFile, standaloneHtml, 'utf8');

const sizeKb = (Buffer.byteLength(standaloneHtml, 'utf8') / 1024).toFixed(1);
console.log(`Built standalone bundle: ${outFile} (${sizeKb} KB)`);
