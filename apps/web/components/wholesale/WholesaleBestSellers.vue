<script setup lang="ts">
import type { WholesaleBestSellerDto } from '@luxtime/shared';
import { formatCop } from '~/utils/format';

const props = defineProps<{ items: WholesaleBestSellerDto[] }>();

const { t } = useLocale();
const { watchPrimaryImage, watchSecondaryImage } = useMediaUrl();
const cart = useWholesaleCartStore();
const { product } = useWholesalePaths();
const analytics = useAnalytics();
const qty = reactive<Record<string, number>>({});

function quantity(id: string) {
  return qty[id] ?? 1;
}

function setQuantity(id: string, stock: number, next: number) {
  qty[id] = Math.min(stock, Math.max(1, next));
}

function badge(item: WholesaleBestSellerDto) {
  if (item.popularity === 'top1') return t('wholesaleCatalog.badgeTop1');
  if (item.popularity === 'top10') return t('wholesaleCatalog.badgeTop10');
  return t('wholesaleCatalog.badgePopular');
}

function stockLabel(stock: number) {
  return stock <= 2 ? t('wholesaleCatalog.lastUnits') : t('wholesaleCatalog.available');
}

function add(item: WholesaleBestSellerDto) {
  cart.addFromWatch(item, quantity(item.id));
  analytics.track('add_to_cart', { slug: item.slug, channel: 'wholesale' });
}
</script>

<template>
  <section v-if="props.items.length" class="best" aria-labelledby="wholesale-best-title">
    <header class="best__head">
      <h2 id="wholesale-best-title">{{ t('wholesaleCatalog.bestTitle') }}</h2>
      <p>{{ t('wholesaleCatalog.bestSubtitle') }}</p>
    </header>
    <div class="best__track">
      <article v-for="item in props.items" :key="item.id" class="best-card">
        <NuxtLink :to="product(item.slug)" class="best-card__media">
          <img
            v-if="watchPrimaryImage(item)"
            :src="watchPrimaryImage(item)!"
            :alt="`${item.brand.name} ${item.model}`"
            class="best-card__img best-card__img--front"
          >
          <img
            v-if="watchSecondaryImage(item)"
            :src="watchSecondaryImage(item)!"
            alt=""
            class="best-card__img best-card__img--back"
          >
          <span class="best-card__rank">#{{ item.rank }}</span>
          <span class="best-card__badge">{{ badge(item) }}</span>
        </NuxtLink>
        <div class="best-card__body">
          <p class="best-card__brand">{{ item.brand.name }}</p>
          <h3>
            <NuxtLink :to="product(item.slug)">{{ item.model }}</NuxtLink>
          </h3>
          <p v-if="item.reference" class="best-card__ref">Ref. {{ item.reference }}</p>
          <p class="best-card__price">{{ formatCop(item.wholesalePrice ?? item.retailPrice) }}</p>
          <p class="best-card__stock" :class="{ 'best-card__stock--low': item.stock <= 2 }">
            {{ stockLabel(item.stock) }}
          </p>
          <div class="best-card__buy">
            <label class="sr-only" :for="`qty-${item.id}`">{{ t('wholesaleCatalog.qty') }}</label>
            <input
              :id="`qty-${item.id}`"
              class="best-card__qty"
              type="number"
              min="1"
              :max="item.stock"
              :value="quantity(item.id)"
              @input="setQuantity(item.id, item.stock, Number(($event.target as HTMLInputElement).value))"
            >
            <button type="button" class="best-card__add" @click="add(item)">
              {{ t('wholesaleCatalog.add') }}
            </button>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped>
.best {
  margin-bottom: 28px;
  min-width: 0;
}

.best__head h2 {
  font-family: var(--font-display);
  font-size: clamp(22px, 3vw, 30px);
  font-weight: 400;
  color: var(--white);
}

.best__head p {
  margin-top: 4px;
  font-size: 13px;
  color: rgba(20, 20, 20, 0.62);
}

.best__track {
  display: flex;
  gap: 12px;
  margin-top: 14px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  padding-bottom: 6px;
}

.best-card {
  flex: 0 0 min(78vw, 240px);
  scroll-snap-align: start;
  min-width: 0;
  background: #f7f1e6;
  border: 1px solid rgba(200, 169, 110, 0.35);
  display: flex;
  flex-direction: column;
}

.best-card__media {
  position: relative;
  display: block;
  aspect-ratio: 1;
  background: #efe6d6;
  overflow: hidden;
}

.best-card__img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  transition: opacity 0.25s ease;
}

.best-card__img--back {
  opacity: 0;
}

@media (hover: hover) and (min-width: 900px) {
  .best-card__media:hover .best-card__img--front {
    opacity: 0;
  }

  .best-card__media:hover .best-card__img--back {
    opacity: 1;
  }
}

.best-card__rank,
.best-card__badge {
  position: absolute;
  top: 8px;
  z-index: 1;
  background: #1a1612;
  color: #e6d3a3;
  font-size: 10px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  padding: 4px 7px;
}

.best-card__rank { left: 8px; }
.best-card__badge { right: 8px; }

.best-card__body {
  display: grid;
  gap: 4px;
  padding: 10px 12px 12px;
}

.best-card__brand {
  font-size: 10px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #9a7b45;
}

.best-card__body h3 {
  font-size: 14px;
  font-weight: 500;
  line-height: 1.25;
}

.best-card__body h3 a {
  color: inherit;
  text-decoration: none;
}

.best-card__ref,
.best-card__stock {
  font-size: 12px;
  color: rgba(20, 20, 20, 0.55);
}

.best-card__stock--low { color: #8a5a12; }

.best-card__price {
  font-size: 15px;
  color: #1a1612;
}

.best-card__buy {
  display: flex;
  gap: 8px;
  margin-top: 6px;
}

.best-card__qty {
  width: 58px;
  border: 1px solid rgba(200, 169, 110, 0.45);
  background: transparent;
  padding: 8px;
  font-size: 13px;
}

.best-card__add {
  flex: 1;
  border: none;
  background: #1a1612;
  color: #f3ead8;
  font-size: 11px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  cursor: pointer;
  padding: 8px;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  border: 0;
}

@media (min-width: 900px) {
  .best__track {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    overflow: visible;
  }

  .best-card { flex: none; }
}

@media (min-width: 1200px) {
  .best__track {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }
}
</style>
