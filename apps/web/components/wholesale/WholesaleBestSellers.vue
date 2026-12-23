<script setup lang="ts">
import type { WholesaleBestSellerDto } from '@luxtime/shared';
import { formatCop } from '~/utils/format';
import { optimizeCloudinaryImageUrl } from '~/utils/media-url';

const props = defineProps<{ items: WholesaleBestSellerDto[] }>();

const { t } = useLocale();
const { watchPrimaryImage } = useMediaUrl();
const cart = useWholesaleCartStore();
const { product } = useWholesalePaths();
const { openProduct } = useWholesaleProductModal();
const analytics = useAnalytics();

function badge(item: WholesaleBestSellerDto) {
  if (item.popularity === 'top1') return t('wholesaleCatalog.badgeTop1');
  if (item.popularity === 'top10') return t('wholesaleCatalog.badgeTop10');
  return t('wholesaleCatalog.badgePopular');
}

function add(item: WholesaleBestSellerDto, e: Event) {
  e.stopPropagation();
  cart.addFromWatch(item, 1);
  analytics.track('add_to_cart', { slug: item.slug, channel: 'wholesale' });
}

function onCardClick(item: WholesaleBestSellerDto, e: MouseEvent) {
  if ((e.target as HTMLElement).closest('.add-btn')) return;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  e.preventDefault();
  openProduct(item.slug);
}

function imageUrl(item: WholesaleBestSellerDto) {
  return optimizeCloudinaryImageUrl(watchPrimaryImage(item), 480);
}
</script>

<template>
  <section v-if="props.items.length" class="best" aria-labelledby="wholesale-best-title">
    <header class="best__head">
      <h2 id="wholesale-best-title">{{ t('wholesaleCatalog.bestTitle') }}</h2>
      <p>{{ t('wholesaleCatalog.bestSubtitle') }}</p>
    </header>
    <div class="best__grid">
      <article v-for="item in props.items" :key="item.id" class="products-card best-card">
        <a :href="product(item.slug)" class="products-card__link" @click="onCardClick(item, $event)">
          <div class="products-img">
            <div class="products-img-badges">
              <span class="badge-limited badge-limited--card">#{{ item.rank }} · {{ badge(item) }}</span>
            </div>
            <img
              v-if="imageUrl(item)"
              :src="imageUrl(item)!"
              :alt="`${item.brand.name} ${item.model}`"
              loading="lazy"
            >
            <div v-else class="watch-placeholder" />
          </div>
          <div class="products-info">
            <p class="products-tag">{{ item.brand.name }}</p>
            <h3 class="products-name">{{ item.model }}</h3>
            <div class="products-bottom">
              <p class="products-price best-card__price">{{ formatCop(item.wholesalePrice ?? item.retailPrice) }}</p>
              <span class="products-card__add-slot" aria-hidden="true" />
            </div>
          </div>
        </a>
        <button
          type="button"
          class="add-btn products-card__add"
          :disabled="item.stock === 0"
          :aria-label="t('wholesaleCatalog.add')"
          @click="add(item, $event)"
        >
          +
        </button>
      </article>
    </div>
  </section>
</template>

<style scoped>
.best {
  padding: 0 60px 20px;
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
  color: var(--white-dim);
}

.best__grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 2px;
  margin-top: 12px;
}

.products-card__link {
  display: block;
  color: inherit;
  text-decoration: none;
}

.products-card__add-slot {
  width: 40px;
  height: 40px;
  flex: 0 0 40px;
}

.products-card__add {
  position: absolute;
  right: 24px;
  bottom: 24px;
  z-index: 2;
}

.best-card__price {
  color: var(--gold, #c8a96e);
}

@media (max-width: 1200px) {
  .best__grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

@media (max-width: 992px) {
  .best__grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .best {
    padding: 0 16px 16px;
  }

  .best__grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 4px;
  }

  .products-card__add-slot {
    width: 22px;
    height: 22px;
    flex-basis: 22px;
  }

  .products-card__add {
    right: 4px;
    bottom: 6px;
    width: 22px;
    height: 22px;
  }
}

@media (max-width: 480px) {
  .best {
    padding-left: 12px;
    padding-right: 12px;
  }
}
</style>
