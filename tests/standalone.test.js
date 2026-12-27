import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STANDALONE_PATH = path.resolve(__dirname, '..', 'dist', 'dropworks-standalone.html');

test('standalone HTML bundle has valid inline JavaScript and preserves dollar tokens', () => {
  const html = fs.readFileSync(STANDALONE_PATH, 'utf8');
  const scriptStart = html.indexOf('<script>');
  const scriptEnd = html.lastIndexOf('</script>');
  assert.ok(scriptStart !== -1 && scriptEnd > scriptStart, 'Expected inline <script> tag');

  const js = html.slice(scriptStart + '<script>'.length, scriptEnd);
  assert.doesNotThrow(() => {
    new vm.Script(js, { filename: 'dropworks-standalone.js' });
  });
  assert.ok(js.includes("glyph: '$'"), "Expected glyph: '$' to remain intact");
  assert.ok(js.includes('+$${rw.totalPayout}'), 'Expected +$${rw.totalPayout} to remain intact');
});
