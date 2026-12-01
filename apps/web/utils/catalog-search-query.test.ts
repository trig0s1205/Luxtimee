import assert from 'node:assert/strict';
import test from 'node:test';
import { nextCatalogSearchQuery, readCatalogQ } from './catalog-search-query';

test('lee q y el search legado', () => {
  assert.equal(readCatalogQ({ q: 'rolex' }), 'rolex');
  assert.equal(readCatalogQ({ search: 'omega' }), 'omega');
  assert.equal(readCatalogQ({}), '');
});

test('escribe q, quita search y resetea page si existe', () => {
  assert.deepEqual(
    nextCatalogSearchQuery({ search: 'viejo', brand: 'rolex', page: '3' }, '  submariner  '),
    { brand: 'rolex', page: '1', q: 'submariner' },
  );
  assert.deepEqual(nextCatalogSearchQuery({ brand: 'rolex' }, ''), { brand: 'rolex' });
  assert.deepEqual(nextCatalogSearchQuery({ page: '2', q: 'a' }, ''), { page: '1' });
});
