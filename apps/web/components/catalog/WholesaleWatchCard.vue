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
const stockLabel = computed(() => `${Math.max(0, props.watch.stock)} UDS`);
const movementLabel = computed(() => props.watch.movementType || '');

function onCardClick(e: MouseEvent) {
  if ((e.target as HTMLElement).closest('.ws-card__add')) return;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  e.preventDefault();
  e.stopPropagation();
  openProduct(props.watch.slug);
}

function addToCart(e: Event) {
  e.stopPropagation();
  cart.addFromWatch(props.watch);
  analytics.track('add_to_cart', { slug: props.watch.slug, channel: 'wholesale' });
}

watch(imageUrl, () => {
  imageReady.value = false;
});
</script>

<template>
  <article class="ws-card" :class="{ 'ws-card--compact': compact }">
    <a
      :href="product(watch.slug)"
      class="ws-card__link"
      @click="onCardClick"
    >
      <div class="ws-card__media">
        <span class="ws-card__stock">{{ stockLabel }}</span>
        <img
          v-if="imageUrl"
          :src="imageUrl"
          :alt="`${watch.brand.name} ${watch.model}`"
          class="ws-card__img"
          :class="{ 'ws-card__img--ready': imageReady }"
          loading="lazy"
          @load="imageReady = true"
        >
        <div v-else class="ws-card__placeholder" />
      </div>
      <div class="ws-card__body">
        <p class="ws-card__brand">{{ watch.brand.name }}</p>
        <h3 class="ws-card__model">{{ watch.model }}</h3>
        <p v-if="movementLabel" class="ws-card__movement">{{ movementLabel }}</p>
        <div class="ws-card__bottom">
          <p class="ws-card__price">{{ formatCop(displayPrice) }}</p>
          <span class="ws-card__add-slot" aria-hidden="true" />
        </div>
      </div>
    </a>
    <button
      type="button"
      class="ws-card__add"
      :disabled="watch.stock === 0"
      :aria-label="watch.stock === 0 ? 'Agotado' : 'Agregar al carrito'"
      @click="addToCart"
    >
      +
    </button>
  </article>
</template>

<style scoped>
.ws-card {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: #f5f2ec;
  border: 1px solid #e5dfd5;
}

.ws-card__link {
  display: flex;
  flex-direction: column;
  flex: 1;
  color: inherit;
  text-decoration: none;
}

.ws-card__media {
  position: relative;
  aspect-ratio: 1;
  background: #faf8f4;
  overflow: hidden;
}

.ws-card__img,
.ws-card__placeholder {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.ws-card__img {
  opacity: 0;
  transition: opacity 0.25s ease;
}

.ws-card__img--ready {
  opacity: 1;
}

.ws-card__placeholder {
  background: #efeae2;
}

.ws-card__stock {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 1;
  padding: 4px 8px;
  border-radius: 999px;
  background: #1f1d1a;
  color: #faf8f4;
  font-family: var(--font-body);
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  line-height: 1.2;
}

.ws-card__body {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px 12px 14px;
  flex: 1;
}

.ws-card__brand {
  font-family: var(--font-body);
  font-size: 10px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #8b6b3e;
}

.ws-card__model {
  font-family: var(--font-display);
  font-size: 18px;
  font-weight: 500;
  line-height: 1.2;
  color: #1f1d1a;
  min-height: 2.4em;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-transform: uppercase;
}

.ws-card__movement {
  font-family: var(--font-body);
  font-size: 12px;
  color: rgba(31, 29, 26, 0.5);
}

.ws-card__bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: auto;
  padding-top: 10px;
}

.ws-card__price {
  font-family: var(--font-display);
  font-size: 20px;
  color: #1f1d1a;
}

.ws-card__add-slot {
  width: 32px;
  height: 32px;
  flex: 0 0 32px;
}

.ws-card__add {
  position: absolute;
  right: 12px;
  bottom: 14px;
  z-index: 2;
  width: 32px;
  height: 32px;
  border: 1px solid #e5dfd5;
  background: #faf8f4;
  color: #1f1d1a;
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
}

.ws-card__add:hover:not(:disabled) {
  border-color: #8b6b3e;
  color: #8b6b3e;
}

.ws-card__add:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

@media (max-width: 639px) {
  .ws-card__body {
    padding: 10px 8px 12px;
  }

  .ws-card__model {
    font-size: 15px;
  }

  .ws-card__price {
    font-size: 16px;
  }

  .ws-card__add,
  .ws-card__add-slot {
    width: 28px;
    height: 28px;
    flex-basis: 28px;
  }

  .ws-card__add {
    right: 8px;
    bottom: 12px;
    font-size: 16px;
  }
}
</style>
