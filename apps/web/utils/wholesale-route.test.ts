import assert from 'node:assert/strict';
import test from 'node:test';
import { WHOLESALE_ACCESS_HEADER } from '@luxtime/shared';
import { wholesaleAccessHeaders, wholesaleAreaPath, wholesaleTokenFromPath } from './wholesale-route';

const token = 'a'.repeat(48);

test('el token sale de la ruta y no de un segmento público', () => {
  assert.equal(wholesaleTokenFromPath(`/mayoristas/${token}/catalogo`), token);
  assert.equal(wholesaleTokenFromPath(`/mayoristas/acceso/${token}`), token);
  assert.equal(wholesaleTokenFromPath('/mayoristas'), '');
  assert.equal(wholesaleTokenFromPath('/mayoristas/catalogo'), '');
  assert.equal(wholesaleTokenFromPath('/mayoristas/acceso/corto'), '');
});

test('las páginas privadas conservan el token y el header no usa cookie', () => {
  assert.equal(wholesaleAreaPath(token, 'catalogo', 'sub'), `/mayoristas/${token}/catalogo/sub`);
  assert.deepEqual(wholesaleAccessHeaders(`/mayoristas/${token}/checkout`), {
    [WHOLESALE_ACCESS_HEADER]: token,
  });
  assert.deepEqual(wholesaleAccessHeaders('/mayoristas'), {});
});
