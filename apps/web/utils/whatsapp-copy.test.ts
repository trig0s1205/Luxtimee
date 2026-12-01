import assert from 'node:assert/strict';
import test from 'node:test';
import {
  WHATSAPP_GENERIC_PREFILL,
  orderConfirmPrefill,
  withOrderConfirmLead,
} from './whatsapp-copy';

test('el prefill genérico no pide fotos ni información del catálogo', () => {
  assert.equal(
    WHATSAPP_GENERIC_PREFILL,
    'Hola, quiero confirmar un pedido / pago o hacer un reclamo de garantía.',
  );
  assert.equal(WHATSAPP_GENERIC_PREFILL.includes('foto'), false);
});

test('el prefill de pedido nombra el número y el pago', () => {
  assert.equal(
    orderConfirmPrefill('LT-1042'),
    'Hola, quiero confirmar mi pedido #LT-1042 y el pago.',
  );
  assert.equal(
    orderConfirmPrefill('  '),
    'Hola, quiero confirmar mi pedido y el pago.',
  );
});

test('el enlace de checkout conserva los datos del pedido', () => {
  const url = withOrderConfirmLead(
    'https://wa.me/573001112233?text=' + encodeURIComponent('*Relojes solicitados*\nSKU: RM-1'),
    'LT-9',
  );
  const text = new URL(url).searchParams.get('text') ?? '';
  assert.match(text, /^Hola, quiero confirmar mi pedido #LT-9 y el pago\./);
  assert.match(text, /SKU: RM-1/);
  assert.equal(url.startsWith('https://wa.me/573001112233?text='), true);
});
