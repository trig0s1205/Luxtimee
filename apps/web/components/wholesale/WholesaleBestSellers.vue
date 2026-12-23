<script setup lang="ts">
import { WHOLESALE_MIN_UNITS, type WholesaleBestSellerDto } from '@luxtime/shared';
import { formatCop } from '~/utils/format';
import { optimizeCloudinaryImageUrl } from '~/utils/media-url';

const props = defineProps<{ items: WholesaleBestSellerDto[] }>();

const { watchPrimaryImage } = useMediaUrl();
const cart = useWholesaleCartStore();
const { product } = useWholesalePaths();
const { openProduct } = useWholesaleProductModal();
const analytics = useAnalytics();

onMounted(() => {
  cart.hydrate();
});

const featured = computed(() => props.items.slice(0, 3));
const top = computed(() => featured.value[0] ?? null);
const runners = computed(() => featured.value.slice(1));

function imageUrl(item: WholesaleBestSellerDto, width = 720) {
  return optimizeCloudinaryImageUrl(watchPrimaryImage(item), width);
}

function priceOf(item: WholesaleBestSellerDto) {
  return formatCop(item.wholesalePrice ?? item.retailPrice);
}

function movementOf(item: WholesaleBestSellerDto) {
  return (item.movementType || 'Movimiento').toUpperCase();
}

function add(item: WholesaleBestSellerDto, e: Event) {
  e.stopPropagation();
  cart.addFromWatch(item, 1);
  analytics.track('add_to_cart', { slug: item.slug, channel: 'wholesale' });
}

function onCardClick(item: WholesaleBestSellerDto, e: MouseEvent) {
  if ((e.target as HTMLElement).closest('.best-add')) return;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  e.preventDefault();
  openProduct(item.slug);
}

function runnerMeta(item: WholesaleBestSellerDto, index: number) {
  const tag = index === 0 ? 'ALTA ROTACIÓN' : 'MÁS PEDIDO';
  return `${item.brand.name} · ${tag}`;
}
</script>

<template>
  <section v-if="featured.length" class="best" aria-labelledby="wholesale-best-title">
    <header class="best__head">
      <div>
        <h2 id="wholesale-best-title">Los más vendidos</h2>
        <p>Las referencias que más se venden. Arma tu pedido con lo que más rota.</p>
      </div>
      <p class="best__cart" data-testid="wholesale-cart-progress">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <path d="M6 7h15l-1.4 8.2a2 2 0 0 1-2 1.8H9.2a2 2 0 0 1-2-1.6L5.2 4H3" stroke-linecap="round" stroke-linejoin="round" />
          <circle cx="9" cy="20" r="1.2" />
          <circle cx="18" cy="20" r="1.2" />
        </svg>
        Pedido mayorista: {{ cart.unitCount }} / {{ WHOLESALE_MIN_UNITS }} uds mínimo
      </p>
    </header>

    <div class="best__bento">
      <article v-if="top" class="best-hero">
        <a :href="product(top.slug)" class="best-hero__link" @click="onCardClick(top, $event)">
          <div class="best-hero__media">
            <span class="best-rank">#1 · TOP 1</span>
            <img
              v-if="imageUrl(top)"
              :src="imageUrl(top)!"
              :alt="`${top.brand.name} ${top.model}`"
            >
            <div v-else class="best-placeholder" />
          </div>
          <div class="best-hero__body">
            <div class="best-hero__meta">
              <span>{{ top.brand.name }}</span>
              <span v-if="top.sku">SKU {{ top.sku }}</span>
            </div>
            <h3>{{ top.model }}</h3>
            <p v-if="top.description" class="best-hero__desc">{{ top.description }}</p>
            <div class="best-hero__pills">
              <span>{{ movementOf(top) }}</span>
              <span>{{ top.stock }} UDS DISPONIBLES</span>
            </div>
            <div class="best-hero__buy">
              <div>
                <p class="best-hero__price-label">Precio mayorista</p>
                <p class="best-hero__price">{{ priceOf(top) }}</p>
              </div>
              <button
                type="button"
                class="best-add best-add--solid"
                :disabled="top.stock === 0"
                @click="add(top, $event)"
              >
                + AGREGAR
              </button>
            </div>
          </div>
        </a>
      </article>

      <div class="best__stack">
        <article v-for="(item, index) in runners" :key="item.id" class="best-side">
          <a :href="product(item.slug)" class="best-side__link" @click="onCardClick(item, $event)">
            <div class="best-side__media">
              <span class="best-rank">#{{ item.rank }}</span>
              <img
                v-if="imageUrl(item, 480)"
                :src="imageUrl(item, 480)!"
                :alt="`${item.brand.name} ${item.model}`"
              >
              <div v-else class="best-placeholder" />
            </div>
            <div class="best-side__body">
              <p class="best-side__meta">{{ runnerMeta(item, index) }}</p>
              <h3>{{ item.model }}</h3>
              <p class="best-side__sub">{{ item.movementType || 'Movimiento' }} · {{ item.stock }} uds disponibles</p>
              <div class="best-side__buy">
                <p class="best-side__price">{{ priceOf(item) }}</p>
                <button
                  type="button"
                  class="best-add best-add--ghost"
                  :disabled="item.stock === 0"
                  :aria-label="`Agregar ${item.model}`"
                  @click="add(item, $event)"
                >
                  +
                </button>
              </div>
            </div>
          </a>
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped>
.best {
  padding: 28px 0 8px;
  min-width: 0;
}

.best__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
}

.best__head h2 {
  font-family: var(--font-display);
  font-size: clamp(28px, 3vw, 36px);
  font-weight: 400;
  color: #1f1d1a;
}

.best__head p {
  margin-top: 4px;
  font-size: 13px;
  color: rgba(31, 29, 26, 0.55);
}

.best__cart {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  margin: 0;
  padding: 8px 12px;
  border: 1px solid #e5dfd5;
  border-radius: 999px;
  background: #faf8f4;
  font-size: 11px;
  letter-spacing: 0.04em;
  color: #1f1d1a;
}

.best__cart svg {
  width: 16px;
  height: 16px;
}

.best__bento {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  gap: 16px;
  align-items: stretch;
}

.best-hero,
.best-side {
  background: #f5f2ec;
  border: 1px solid #e5dfd5;
  min-width: 0;
}

.best-hero__link,
.best-side__link {
  display: flex;
  align-items: stretch;
  height: 100%;
  color: inherit;
  text-decoration: none;
}

.best-hero__media,
.best-side__media {
  position: relative;
  background: #faf8f4;
  overflow: hidden;
  align-self: stretch;
}

.best-hero__media {
  flex: 0 0 46%;
  min-height: 320px;
}

.best-hero__media img,
.best-side__media img,
.best-placeholder {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.best-placeholder {
  min-height: 160px;
  background: #efeae2;
}

.best-rank {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 1;
  padding: 5px 8px;
  background: #1f1d1a;
  color: #faf8f4;
  font-size: 10px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.best-hero__body {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 22px 22px 20px;
  flex: 1;
  min-width: 0;
}

.best-hero__meta {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  font-size: 11px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #8b6b3e;
}

.best-hero__meta span:last-child {
  color: rgba(31, 29, 26, 0.45);
}

.best-hero h3,
.best-side h3 {
  font-family: var(--font-display);
  font-weight: 500;
  color: #1f1d1a;
  text-transform: uppercase;
}

.best-hero h3 {
  font-size: clamp(26px, 2.4vw, 34px);
  line-height: 1.1;
}

.best-hero__desc {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  font-size: 13px;
  line-height: 1.5;
  color: rgba(31, 29, 26, 0.62);
}

.best-hero__pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.best-hero__pills span {
  padding: 5px 9px;
  border: 1px solid #e5dfd5;
  font-size: 10px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #1f1d1a;
}

.best-hero__buy,
.best-side__buy {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  margin-top: auto;
}

.best-hero__price-label {
  font-size: 10px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: rgba(31, 29, 26, 0.5);
}

.best-hero__price,
.best-side__price {
  font-family: var(--font-display);
  color: #1f1d1a;
}

.best-hero__price {
  font-size: 32px;
  line-height: 1;
}

.best-add {
  cursor: pointer;
}

.best-add--solid {
  padding: 12px 16px;
  border: none;
  background: #8b6b3e;
  color: #faf8f4;
  font-size: 11px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.best-add--solid:hover:not(:disabled) {
  background: #7d5d32;
}

.best-add--ghost {
  width: 36px;
  height: 36px;
  border: 1px solid #e5dfd5;
  background: #faf8f4;
  color: #1f1d1a;
  font-size: 20px;
  line-height: 1;
}

.best-add:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.best__stack {
  display: grid;
  grid-template-rows: 1fr 1fr;
  gap: 16px;
  min-height: 100%;
}

.best-side__media {
  flex: 0 0 42%;
  min-height: 148px;
}

.best-side__body {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 16px;
  flex: 1;
  min-width: 0;
}

.best-side__meta {
  font-size: 10px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #8b6b3e;
}

.best-side h3 {
  font-size: 22px;
  line-height: 1.15;
}

.best-side__sub {
  font-size: 12px;
  color: rgba(31, 29, 26, 0.5);
}

.best-side__price {
  font-size: 24px;
}

@media (max-width: 980px) {
  .best__bento {
    grid-template-columns: 1fr;
  }

  .best-hero__link {
    flex-direction: column;
  }

  .best-hero__media {
    flex-basis: auto;
    aspect-ratio: 1;
    min-height: 0;
  }

  .best-side__media {
    flex: 0 0 38%;
    min-height: 132px;
  }

  .best__head {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
