import { test, expect } from '@playwright/test';
import { acceptCookies } from './helpers/setup';

const TOKEN = 'a'.repeat(40);

const sampleWatch = {
  id: 'w1',
  sku: 'LUX-RM-001',
  slug: 'richard-mille-blanco',
  brand: { id: 'b1', name: 'Richard Mille', slug: 'richard-mille' },
  category: { id: 'c1', name: 'Clásicos', slug: 'clasicos' },
  model: 'Richard Mille Blanco',
  reference: 'RM-001',
  gender: 'Unisex',
  warrantyMonths: 12,
  movementType: 'Automático',
  functions: [],
  specs: {},
  retailPrice: 90000,
  wholesalePrice: 60000,
  stock: 8,
  status: 'DISPONIBLE',
  isActive: true,
  isPublished: true,
  isLimitedEdition: false,
  description: 'Caja de acero, esfera clara y brazalete de alta rotación para pedido mayorista.',
  faqs: [],
  images: ['https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=800&q=80'],
  mainImageIndex: 0,
  primaryImageUrl: 'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=800&q=80',
  secondaryImageUrl: 'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=800&q=80',
  frontImageUrl: 'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=800&q=80',
  backImageUrl: 'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=800&q=80',
  createdAt: '2026-01-01T00:00:00.000Z',
};

function watchAt(index: number) {
  return {
    ...sampleWatch,
    id: `w${index}`,
    sku: `LUX-RM-00${index}`,
    slug: `richard-mille-${index}`,
    model: index === 1 ? 'Richard Mille Blanco' : `Modelo ${index}`,
    stock: 4 + index,
  };
}

async function mockWholesaleCatalog(page: import('@playwright/test').Page) {
  const watches = [1, 2, 3, 4, 5, 6].map(watchAt);
  await page.route('**/wholesale-access/session', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ name: 'Socio Demo', email: 'socio@luxtimee.test' }),
    });
  });
  await page.route('**/catalog/wholesale/best-sellers**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(watches.slice(0, 3).map((watch, index) => ({
        ...watch,
        rank: index + 1,
        popularity: index === 0 ? 'top1' : 'top10',
      }))),
    });
  });
  await page.route('**/catalog/wholesale?**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data: watches, total: watches.length, page: 1, limit: 30 }),
    });
  });
  await page.route('**/catalog/wholesale', async (route) => {
    if (route.request().url().includes('best-sellers')) {
      await route.fallback();
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data: watches, total: watches.length, page: 1, limit: 30 }),
    });
  });
  await page.route('**/wholesale-offers/catalog', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        extras: [
          { id: 'pila', name: 'Pila', price: 5000 },
          { id: 'pano', name: 'Paño', price: 3000 },
          { id: 'caja', name: 'Caja extra', price: 8000 },
        ],
        packages: [],
      }),
    });
  });
  await page.route('**/catalog/wholesale/*', async (route) => {
    const slug = route.request().url().split('/catalog/wholesale/')[1]?.split('?')[0] ?? '';
    if (!slug || slug === 'best-sellers') {
      await route.fallback();
      return;
    }
    const watch = watches.find((item) => item.slug === slug) ?? watches[0];
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(watch),
    });
  });
}

test.describe('Portal mayoristas', () => {
  test.beforeEach(async ({ page }) => {
    await acceptCookies(page);
  });

  test('landing mayoristas carga', async ({ page }) => {
    await page.goto('/mayoristas');
    await expect(page.locator('body')).toContainText(/mayorista|mayor/i);
  });

  test('catálogo mayorista sin sesión redirige al landing', async ({ page }) => {
    await page.goto('/mayoristas/catalogo');
    await expect(page).toHaveURL(/\/mayoristas\/?$/);
  });

  test('nav tiene enlace Mayoristas', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#navbar').getByRole('link', { name: 'Mayoristas' })).toBeVisible();
  });

  test('catálogo mayorista muestra layout editorial', async ({ page }) => {
    await mockWholesaleCatalog(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/mayoristas/${TOKEN}/catalogo`);
    await expect(page.getByRole('heading', { name: 'Catálogo mayorista' })).toBeVisible();
    await expect(page.getByText('Acceso privado')).toBeVisible();
    await expect(page.getByText(/relojes disponibles/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /TODOS/i })).toBeVisible();
    await expect(page.getByPlaceholder('Buscar marca, modelo o SKU')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cerrar acceso' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Los más vendidos' })).toBeVisible();
    await expect(page.getByTestId('wholesale-cart-progress')).toContainText('0 / 4');
    await expect(page.getByRole('heading', { name: 'Colección completa' })).toBeVisible();
    await expect(page.getByText(/Mostrando 1–6 de 6 relojes/)).toBeVisible();
    await expect(page.getByText('#1 · TOP 1')).toBeVisible();
    await expect(page.getByRole('button', { name: '+ AGREGAR' })).toBeVisible();
  });

  test('catálogo mayorista móvil conserva filtros y grilla', async ({ page }) => {
    await mockWholesaleCatalog(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/mayoristas/${TOKEN}/catalogo`);
    await expect(page.getByRole('heading', { name: 'Catálogo mayorista' })).toBeVisible();
    await expect(page.getByPlaceholder('Buscar marca, modelo o SKU')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Colección completa' })).toBeVisible();
    await page.locator('.ws-card').first().click();
    await expect(page.locator('.wholesale-product-modal')).toBeVisible();
    await expect(page.locator('.detail-sticky-bar')).toBeVisible();
    await expect(page.getByText('Extras por reloj')).toHaveCount(0);
    await expect(page.getByText(/Pila|Paño|Caja extra/)).toHaveCount(0);
  });

  test('ficha y carrito mayorista no ofrecen extras pagados', async ({ page }) => {
    await mockWholesaleCatalog(page);
    await page.addInitScript(() => {
      localStorage.setItem('LUXTIMEE-cart-wholesale', JSON.stringify([{
        watchId: 'w1',
        slug: 'richard-mille-1',
        productName: 'Richard Mille Richard Mille Blanco',
        productRef: 'richard-mille-1',
        productImage: null,
        quantity: 4,
        retailPrice: 90000,
        wholesalePrice: 60000,
        stock: 8,
        extras: [{ extraId: 'pila', name: 'Pila', quantity: 2 }],
      }]));
    });
    await page.goto(`/mayoristas/${TOKEN}/catalogo/richard-mille-1`);
    await expect(page.getByRole('heading', { name: 'Richard Mille Blanco' })).toBeVisible();
    await expect(page.getByText('Extras por reloj')).toHaveCount(0);
    await page.goto(`/mayoristas/${TOKEN}/carrito`);
    await expect(page.getByRole('heading', { name: 'Tu carrito mayorista' })).toBeVisible();
    await expect(page.getByText('Extras por reloj')).toHaveCount(0);
    await expect(page.getByText(/2 Pila/)).toHaveCount(0);
    await expect(page.getByText(/60\.000/)).toBeVisible();
  });
});
