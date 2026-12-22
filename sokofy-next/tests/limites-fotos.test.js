// O limite de fotos tem de ser igual no ecrã e no servidor (uploadLimits.js do backend = 20).
const { test } = require('node:test');
const assert = require('assert');
const fs = require('fs'), path = require('path');
const ler = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('anúncios, reels e histórias aceitam 20 fotos', () => {
  assert.match(ler('components/forms/AnuncioEditor.jsx'), /const MAX_FOTOS = 20\b/);
  assert.match(ler('components/forms/ReelEditor.jsx'), /export const MAX_FOTOS = 20\b/);
  assert.match(ler('lib/historia.js'), /export const MAX_SLIDES = 20\b/);
});
test('sem limites antigos esquecidos (4, 6 ou 10 fotos)', () => {
  assert.doesNotMatch(ler('components/forms/AnuncioEditor.jsx'), /MAX_FOTOS = (4|6|10)\b/);
  assert.doesNotMatch(ler('components/forms/ReelEditor.jsx'), /MAX_FOTOS = (4|6|10)\b/);
});
