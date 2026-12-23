<script setup lang="ts">
import { formatCop } from '~/utils/format';

definePageMeta({ middleware: ['wholesale'] });

const route = useRoute();
const { catalog: catalogPath } = useWholesalePaths();
const catalogApi = useCatalogData();
const cart = useWholesaleCartStore();
const analytics = useAnalytics();
const { catalog: offers } = useWholesaleQuote();
const { watchPrimaryImage, watchSecondaryImage } = useMediaUrl();

const slug = computed(() => String(route.params.slug));
const qty = ref(1);

const { data: watch, error } = await useAsyncData(
  'wholesale-product',
  () => catalogApi.getWholesaleBySlug(slug.value),
  { watch: [slug], server: false },
);

if (error.value) {
  throw createError({ statusCode: 404, message: 'Producto no encontrado' });
}

const selected = reactive<Record<string, number>>({});

const displayPrice = computed(() => {
  const base = watch.value?.wholesalePrice ?? watch.value?.retailPrice ?? 0;
  const extras = offers.value?.extras ?? [];
  const extraTotal = extras.reduce((sum, extra) => sum + extra.price * (selected[extra.id] ?? 0), 0);
  return base + extraTotal;
});

function setQty(next: number) {
  const stock = watch.value?.stock ?? 1;
  qty.value = Math.min(stock, Math.max(1, next));
}

function onExtraChange(extra: { extraId: string; quantity: number }) {
  selected[extra.extraId] = extra.quantity;
}

function addToCart() {
  if (!watch.value) return;
  const picked = (offers.value?.extras ?? [])
    .filter((extra) => (selected[extra.id] ?? 0) > 0)
    .map((extra) => ({
      extraId: extra.id,
      name: extra.name,
      quantity: selected[extra.id] ?? 0,
    }));
  cart.addFromWatch(watch.value, qty.value, picked);
  analytics.track('add_to_cart', { slug: watch.value.slug, channel: 'wholesale' });
}

usePageSeo(() => ({
  title: watch.value ? `${watch.value.brand.name} ${watch.value.model} — Mayorista` : 'Catálogo mayorista — LUXTIMEE',
  description: 'Ficha privada del catálogo mayorista LUXTIMEE.',
  noindex: true,
}));
</script>

<template>
  <div v-if="watch" class="product-page wholesale-product-page">
    <NuxtLink :to="catalogPath" class="wholesale-product-back">← Volver al catálogo mayorista</NuxtLink>

    <div class="product-page-grid">
      <div class="product-gallery-col">
        <CatalogProductGallery
          fluid
          :front-url="watchPrimaryImage(watch)"
          :back-url="watchSecondaryImage(watch)"
          :alt="`${watch.brand.name} ${watch.model}`"
        />
      </div>

      <div class="product-info-col">
        <div class="product-info-head">
          <p class="products-tag">{{ watch.brand.name }}</p>
          <h1 class="detail-title product-detail-title">{{ watch.model }}</h1>
          <p class="detail-ref">{{ watch.movementType }} · Ref. {{ watch.reference || watch.slug }}</p>
          <p class="detail-price product-detail-price">{{ formatCop(displayPrice) }}</p>
          <p class="product-stock-note">Precio mayorista · Stock {{ watch.stock }}</p>
          <p
            v-if="watch.wholesalePrice && watch.wholesalePrice !== watch.retailPrice"
            class="wholesale-retail-note"
          >
            P.V.P.: {{ formatCop(watch.retailPrice) }}
          </p>

          <WholesaleExtraPicker
            class="wholesale-product-extras"
            :extras="offers?.extras ?? []"
            :selected="Object.entries(selected).map(([extraId, quantity]) => ({ extraId, quantity }))"
            @change="onExtraChange"
          />

          <div class="detail-actions detail-actions--desktop">
            <div class="detail-qty" role="group" aria-label="Cantidad">
              <button type="button" class="detail-qty__btn" aria-label="Quitar" @click="setQty(qty - 1)">−</button>
              <span class="detail-qty__value">{{ qty }}</span>
              <button type="button" class="detail-qty__btn" aria-label="Sumar" @click="setQty(qty + 1)">+</button>
            </div>
            <button type="button" class="btn-add-to-cart" :disabled="watch.stock === 0" @click="addToCart">
              Agregar al carrito mayorista
            </button>
          </div>
        </div>

        <section v-if="watch.description" class="wholesale-product-desc">
          <h2>Descripción</h2>
          <p>{{ watch.description }}</p>
        </section>
      </div>
    </div>

    <div class="detail-sticky-bar wholesale-product-sticky">
      <div class="detail-qty" role="group" aria-label="Cantidad">
        <button type="button" class="detail-qty__btn" aria-label="Quitar" @click="setQty(qty - 1)">−</button>
        <span class="detail-qty__value">{{ qty }}</span>
        <button type="button" class="detail-qty__btn" aria-label="Sumar" @click="setQty(qty + 1)">+</button>
      </div>
      <button type="button" class="btn-add-to-cart" :disabled="watch.stock === 0" @click="addToCart">
        Agregar
      </button>
    </div>
  </div>
</template>

<style scoped>
.wholesale-product-back {
  display: inline-flex;
  margin-bottom: 16px;
  color: var(--gold);
  font-size: 13px;
  text-decoration: none;
}

.wholesale-retail-note,
.product-stock-note {
  margin: 0 0 12px;
  font-size: 12px;
  color: var(--white-dim);
}

.wholesale-product-extras {
  margin: 16px 0;
  text-align: left;
}

.wholesale-product-desc {
  margin-top: 24px;
  text-align: left;
  color: var(--white-dim);
  line-height: 1.6;
}

.wholesale-product-desc h2 {
  font-family: var(--font-display);
  font-size: 22px;
  color: var(--white);
  margin-bottom: 8px;
}

.wholesale-product-sticky {
  display: none;
}

@media (max-width: 767px) {
  .wholesale-product-page {
    padding-bottom: 96px;
  }

  .detail-actions--desktop {
    display: none;
  }

  .wholesale-product-sticky {
    display: flex;
  }
}
</style>
