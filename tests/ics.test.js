import { test } from 'node:test';
import assert from 'node:assert/strict';
import { textoIcs } from '../lib/ics.js';

test('calendário: uma hora de duração e texto escapado', () => {
  const t = textoIcs({ id: '1', titulo: 'Corte, barba', inicio: '2027-01-05T10:00:00Z', nota: 'a\nb' });
  assert.match(t, /DTSTART:20270105T100000Z\r\nDTEND:20270105T110000Z/);
  assert.match(t, /SUMMARY:Corte\\, barba\r\nDESCRIPTION:a\\nb/);
});
