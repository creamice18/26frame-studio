import test from 'node:test'; import assert from 'node:assert/strict';
import * as L from '../js/logic.js';
const at = t => `2026-12-22T${t}:00+07:00`, s = (a, b, id) => ({ id, starts_at: at(a), ends_at: at(b) });
test('bentrok', () => {
  const l = [s('09:00', '10:00', 1)];
  assert.equal(L.hasOverlap(l, s('09:30', '10:30')), true);
  assert.equal(L.hasOverlap(l, s('10:00', '11:00')), false);
  assert.equal(L.hasOverlap(l, s('09:00', '10:00', 1)), false);
  assert.equal(L.validRange(at('10:00'), at('09:00')), false);
});
test('ukuran', () => { assert.deepEqual(L.fitSize(6000, 4000, 1600), [1600, 1067]); assert.deepEqual(L.fitSize(800, 600, 1600), [800, 600]); });
test('daftar', () => assert.equal(L.fileList(['IMG_10', 'IMG_2']), 'IMG_2\nIMG_10'));
test('WIB', () => assert.equal(L.wibDate('2026-12-21T17:30:00Z'), '2026-12-22'));
