<script setup lang="ts">
import type { WatchPublicDto } from '@luxtime/shared';
import { formatCop } from '~/utils/format';
import { optimizeCloudinaryImageUrl } from '~/utils/media-url';

const props = withDefaults(defineProps<{
  watch: WatchPublicDto;
  compact?: boolean;
}>(), {
  compact: true,
});

const { watchPrimaryImage } = useMediaUrl();
const cart = useWholesaleCartStore();
const { product } = useWholesalePaths();
const { openProduct } = useWholesaleProductModal();
const analytics = useAnalytics();

const imageUrl = computed(() => optimizeCloudinaryImageUrl(watchPrimaryImage(props.watch), 480));
const imageReady = ref(false);
const displayPrice = computed(() => props.watch.wholesalePrice ?? props.watch.retailPrice);

const stockLabel = computed(() => {
  if (props.watch.stock <= 0) return 'Agotado';
  if (props.watch.stock <= 3) return `${props.watch.stock} uds`;
  return `${props.watch.stock} uds`;
});

function onCardClick(e: MouseEvent) {
  if ((e.target as HTMLElement).closest('.add-btn')) return;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  e.preventDefault();
  e.stopPropagation();
  openProduct(props.watch.slug);
}

function addToCart(e: Event) {
  e.stopPropagation();
  cart.addFromWatch(props.watch);
  analytics.track('add_to_cart', { slug: props.watch.slug, channel: 'wholesale' });
  const btn = e.currentTarget as HTMLButtonElement;
  const orig = btn.textContent;
  btn.textContent = '✓';
  btn.classList.add('added');
  setTimeout(() => {
    btn.textContent = orig;
    btn.classList.remove('added');
  }, 1500);
}

watch(imageUrl, () => {
  imageReady.value = false;
});
</script>

<template>
  <article class="products-card wholesale-watch-card" :class="{ 'wholesale-watch-card--compact': compact }">
    <a
      :href="product(watch.slug)"
      class="products-card__link"
      @click="onCardClick"
    >
      <div class="products-img">
        <div class="products-img-badges products-img-badges--solo-stock">
          <span class="product-stock-badge">{{ stockLabel }}</span>
        </div>
        <img
          v-if="imageUrl"
          :src="imageUrl"
          :alt="`${watch.brand.name} ${watch.model}`"
          class="media-reveal"
          :class="{ 'media-reveal--ready': imageReady }"
          loading="lazy"
          @load="imageReady = true"
        >
        <div v-else class="watch-placeholder" />
      </div>
      <div class="products-info">
        <p class="products-tag">{{ watch.brand.name }}</p>
        <h3 class="products-name">{{ watch.model }}</h3>
        <p v-if="watch.movementType" class="products-ref">{{ watch.movementType }}</p>
        <div class="products-bottom">
          <p class="products-price wholesale-watch-card__price">{{ formatCop(displayPrice) }}</p>
          <span class="products-card__add-slot" aria-hidden="true" />
        </div>
      </div>
    </a>
    <button
      type="button"
      class="add-btn products-card__add"
      :disabled="watch.stock === 0"
      :aria-label="watch.stock === 0 ? 'Agotado' : 'Agregar al carrito'"
      @click="addToCart"
    >
      +
    </button>
  </article>
</template>

<style scoped>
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

.wholesale-watch-card__price {
  color: var(--gold, #c8a96e);
}

.products-card__add:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

@media (max-width: 639px) {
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
</style>
