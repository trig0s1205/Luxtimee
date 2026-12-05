import assert from 'node:assert/strict';
import test from 'node:test';
import { adminSessionRedirect, hasStaffSessionCookie } from './admin-session';

test('sin cookie, /admin y el TPV redirigen a vigilancia', () => {
  assert.equal(adminSessionRedirect('/admin', ''), '/vigilancia');
  assert.equal(adminSessionRedirect('/admin/pos', undefined), '/vigilancia');
  assert.equal(adminSessionRedirect('/admin/pos/caja', 'otra=1'), '/vigilancia');
});

test('access o refresh con valor deja pasar al panel y al vendedor', () => {
  assert.equal(
    adminSessionRedirect('/admin/pos', 'LUXTIMEE_refresh=abc'),
    null,
  );
  assert.equal(
    adminSessionRedirect('/admin/inventario', 'foo=1; LUXTIMEE_access=jwt'),
    null,
  );
  assert.equal(hasStaffSessionCookie('LUXTIMEE_access=; LUXTIMEE_refresh='), false);
});

test('login, assets y el resto del sitio no se tocan', () => {
  assert.equal(adminSessionRedirect('/acceso/slug', ''), null);
  assert.equal(adminSessionRedirect('/vigilancia', ''), null);
  assert.equal(adminSessionRedirect('/_nuxt/entry.js', ''), null);
  assert.equal(adminSessionRedirect('/admin/logo.png', ''), null);
  assert.equal(adminSessionRedirect('/catalogo', ''), null);
});
