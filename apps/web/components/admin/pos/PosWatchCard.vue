<script setup lang="ts">
import type { PosCatalogWatchDto } from '@luxtime/shared';
import { formatCop } from '~/utils/format';
import { optimizeCloudinaryImageUrl } from '~/utils/media-url';
import {
  fallbackGallery,
  photoInitials,
} from '~/utils/pos-catalog';

const props = defineProps<{
  watch: PosCatalogWatchDto;
  cartQty: number;
}>();

const emit = defineEmits<{
  add: [];
  openGallery: [];
}>();

const { resolve } = useMediaUrl();
const imageBroken = ref(false);

const imageSrc = computed(() => {
  if (imageBroken.value) return null;
  const raw = fallbackGallery(props.watch.gallery, props.watch.imageUrl)[0] ?? null;
  if (!raw) return null;
  return optimizeCloudinaryImageUrl(resolve(raw) ?? raw, 160);
});

const atLimit = computed(() => props.watch.stock <= 0 || props.cartQty >= props.watch.stock);
const addLabel = computed(() => {
  if (props.watch.stock <= 0) return 'Sin stock';
  if (atLimit.value) return 'Sin más unidades';
  return '+ Agregar';
});

const stockLabel = computed(() => {
  if (props.watch.stock === 1) return 'Última unidad';
  if (props.watch.stock <= 0) return 'Agotado';
  return `${props.watch.stock} disp.`;
});
const initials = computed(() =>
  photoInitials(props.watch.brandName, props.watch.model),
);

watch(
  () => props.watch.id,
  () => {
    imageBroken.value = false;
  },
);
</script>

<template>
  <article class="pos-card admin-record-card">
    <button
      type="button"
      class="pos-card__media"
      :aria-label="`Ver fotos de ${watch.brandName} ${watch.model}`"
      @click="emit('openGallery')"
    >
      <img
        v-if="imageSrc"
        :src="imageSrc"
        :alt="`${watch.brandName} ${watch.model}`"
        loading="lazy"
        decoding="async"
        @error="imageBroken = true"
      >
      <span v-else class="pos-card__placeholder" aria-hidden="true">
        <span class="pos-card__initials">{{ initials }}</span>
      </span>
    </button>

    <div class="pos-card__body">
      <div class="pos-card__meta">
        <p class="pos-card__brand">{{ watch.brandName }}</p>
        <p class="pos-card__sku">{{ watch.sku }}</p>
      </div>
      <h3 class="pos-card__model">{{ watch.model }}</h3>
      <div class="pos-card__meta">
        <p class="pos-card__price">{{ formatCop(watch.retailPrice) }}</p>
        <span
          class="pos-card__badge"
          :class="{ 'is-last': watch.stock === 1, 'is-out': watch.stock <= 0 }"
        >
          {{ stockLabel }}
        </span>
      </div>
      <p v-if="watch.limitedEditionNumber" class="pos-card__limited">
        Edición limitada N.º {{ watch.limitedEditionNumber }}
      </p>
      <button
        type="button"
        class="pos-card__add"
        :disabled="atLimit"
        @click="emit('add')"
      >
        {{ addLabel }}
      </button>
    </div>
  </article>
</template>

<style scoped>
.pos-card {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  min-width: 0;
  overflow: hidden;
  background: #fff;
  border: 1px solid #e8e0d5;
  border-radius: 14px;
}

.pos-card__media {
  width: 100%;
  aspect-ratio: 1;
  border: 0;
  border-radius: 14px 14px 0 0;
  background: #f7f3ea;
  padding: 0;
  cursor: pointer;
  overflow: hidden;
}

.pos-card__media img,
.pos-card__placeholder {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.pos-card__placeholder {
  display: grid;
  place-content: center;
  color: #8a7a5a;
  background: #f3eee3;
}

.pos-card__initials {
  font-family: var(--lux-font-display, Cormorant, Georgia, serif);
  font-size: 1rem;
  color: var(--lux-gold, #b8962e);
}

.pos-card__body {
  display: grid;
  gap: 8px;
  min-width: 0;
  padding: 12px;
}

.pos-card__meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.pos-card__brand {
  margin: 0;
  color: #8a7a62;
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pos-card__model {
  margin: 0;
  font-size: 0.98rem;
  font-weight: 700;
  line-height: 1.25;
  color: #2b241c;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.pos-card__sku {
  margin: 0;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  color: #6f6458;
  font-size: 12px;
  flex-shrink: 0;
}

.pos-card__price {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 700;
  color: #2b241c;
}

.pos-card__badge {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding: 0 8px;
  border-radius: 999px;
  background: #e8f6ee;
  color: #1f7a45;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.pos-card__badge.is-last {
  background: #fff4e5;
  color: #b45309;
}

.pos-card__badge.is-out {
  background: #fde8e8;
  color: #b91c1c;
}

.pos-card__limited {
  margin: 0;
  font-size: 12px;
  color: #6f6458;
}

.pos-card__add {
  width: 100%;
  height: 40px;
  border: 1px solid #e8e0d5;
  border-radius: 10px;
  background: #faf7f2;
  color: #5c4318;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  cursor: pointer;
}

.pos-card__add:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
</style>
