import assert from 'node:assert/strict';
import test from 'node:test';
import { catalogPageList } from './pos-catalog';
import { catalogRange, catalogTotalPages, parseCatalogPage } from './catalog-pagination';

test('lista con elipsis: primera, última, actual y vecinos', () => {
  assert.deepEqual(catalogPageList(6, 12), [1, '…', 5, 6, 7, '…', 12]);
  assert.deepEqual(catalogPageList(1, 12), [1, 2, '…', 12]);
  assert.deepEqual(catalogPageList(12, 12), [1, '…', 11, 12]);
  assert.deepEqual(catalogPageList(2, 12), [1, 2, 3, '…', 12]);
});

test('pocas páginas no usan elipsis', () => {
  assert.deepEqual(catalogPageList(1, 1), [1]);
  assert.deepEqual(catalogPageList(3, 5), [1, 2, 3, 4, 5]);
  assert.deepEqual(catalogPageList(99, 3), [1, 2, 3]);
});

test('móvil muestra menos vecinos', () => {
  assert.deepEqual(catalogPageList(6, 12, { siblings: 0 }), [1, '…', 6, '…', 12]);
  assert.deepEqual(catalogPageList(1, 12, { siblings: 0 }), [1, '…', 12]);
});

test('página inválida cae en 1', () => {
  assert.equal(parseCatalogPage(undefined), 1);
  assert.equal(parseCatalogPage(''), 1);
  assert.equal(parseCatalogPage('0'), 1);
  assert.equal(parseCatalogPage('-3'), 1);
  assert.equal(parseCatalogPage('abc'), 1);
  assert.equal(parseCatalogPage('2.5'), 1);
  assert.equal(parseCatalogPage('4'), 4);
  assert.equal(parseCatalogPage(['8']), 8);
});

test('rango mostrado y última página', () => {
  assert.equal(catalogTotalPages(0), 1);
  assert.equal(catalogTotalPages(30), 1);
  assert.equal(catalogTotalPages(31), 2);
  assert.equal(catalogTotalPages(245), 9);
  assert.deepEqual(catalogRange(2, 245), { start: 31, end: 60, total: 245 });
  assert.deepEqual(catalogRange(9, 245), { start: 241, end: 245, total: 245 });
  assert.deepEqual(catalogRange(40, 245), { start: 241, end: 245, total: 245 });
});
