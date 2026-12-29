import { test } from 'node:test';
import assert from 'node:assert/strict';
import { textoCsv } from '../lib/csv.js';

test('CSV escapa aspas e neutraliza fórmulas', () => {
  assert.equal(textoCsv([['a"b', '=1+1', null]]), '\ufeff"a""b";"\'=1+1";""');
});
