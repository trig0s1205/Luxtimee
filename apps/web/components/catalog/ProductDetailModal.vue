<script setup lang="ts">
import type { WatchPublicDto } from '@luxtime/shared';
import { formatCop } from '~/utils/format';
import { LUXTIMEE_EXPERIENCE_ITEMS } from '~/constants/luxtime-experience';
import { WHATSAPP_PRODUCT_NOTE } from '~/utils/whatsapp-copy';

const { open, slug, closeProduct } = useProductModal();
useBodyScrollLock(open);
const catalog = useCatalogData();
const cart = useCartStore();
const { t } = useLocale();

const product = ref<WatchPublicDto | null>(null);
const loading = ref(false);
const { watchPrimaryImage } = useMediaUrl();
const { start: startProgress, finish: finishProgress } = useStorefrontRouteProgress();
const detailImageReady = ref(false);

watch(slug, async (s) => {
  if (!s) {
    product.value = null;
    detailImageReady.value = false;
    return;
  }
  loading.value = true;
  detailImageReady.value = false;
  startProgress();
  try {
    product.value = await catalog.getBySlug(s);
  } catch {
    product.value = null;
    closeProduct();
  } finally {
    loading.value = false;
    finishProgress();
  }
});

function addToCart() {
  if (!product.value) return;
  cart.addFromWatch(product.value);
  closeProduct();
}

function onOverlayClick(e: MouseEvent) {
  if (e.target === e.currentTarget) closeProduct();
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && open.value) closeProduct();
}

onMounted(() => window.addEventListener('keydown', onKeydown));
onUnmounted(() => window.removeEventListener('keydown', onKeydown));
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="product-detail-modal"
      @click="onOverlayClick"
    >
      <div class="product-detail-content product-detail-content--scroll">
        <button type="button" class="detail-back-btn" :aria-label="t('nav.back')" @click="closeProduct">
          <UiBackArrowIcon />
          <span class="detail-back-btn__label">{{ t('nav.back') }}</span>
        </button>
        <button type="button" class="detail-close-btn" aria-label="Cerrar" @click="closeProduct">×</button>
        <div v-if="loading" class="detail-wrapper detail-wrapper--skeleton" aria-busy="true">
          <div class="detail-skeleton-image storefront-shimmer" />
          <div class="detail-skeleton-info">
            <div class="detail-skeleton-line storefront-shimmer w-28" />
            <div class="detail-skeleton-line storefront-shimmer w-full" />
            <div class="detail-skeleton-line storefront-shimmer w-3/5" />
            <div class="detail-skeleton-line storefront-shimmer w-40 h-8 mt-4" />
            <div class="detail-skeleton-btn storefront-shimmer" />
          </div>
        </div>
        <div v-else-if="product" class="detail-wrapper detail-wrapper--loaded">
          <div class="detail-image-col">
            <NuxtLink
              :to="`/producto/${product.slug}`"
              class="detail-image-link"
              :aria-label="`Ver fotos de ${product.brand.name} ${product.model}`"
              @click="closeProduct"
            >
              <div id="detail-image-container" class="detail-image-box">
                <img
                  v-if="watchPrimaryImage(product)"
                  :src="watchPrimaryImage(product)"
                  :alt="`${product.brand.name} ${product.model}`"
                  class="product-real-img media-reveal"
                  :class="{ 'media-reveal--ready': detailImageReady }"
                  @load="detailImageReady = true"
                >
                <span class="detail-photos-hint">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                    <path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
                    <circle cx="12" cy="13" r="3.2" />
                  </svg>
                  Ver fotos
                </span>
              </div>
            </NuxtLink>
          </div>
          <div class="detail-info-col">
            <p v-if="product.stock <= 3 && product.stock > 0" id="detail-badge" class="detail-badge">Edición limitada</p>
            <h2 id="detail-title" class="detail-title">{{ product.brand.name }} {{ product.model }}</h2>
            <p id="detail-category" class="detail-category">{{ product.movementType }}</p>
            <p id="detail-ref" class="detail-ref">Ref. {{ product.slug }}</p>
            <p id="detail-price" class="detail-price">{{ formatCop(product.retailPrice) }}</p>
            <div class="detail-actions">
              <NuxtLink
                :to="`/producto/${product.slug}`"
                class="btn-gallery-link"
                @click="closeProduct"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                  <path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
                  <circle cx="12" cy="13" r="3.2" />
                </svg>
                Ver fotos del reloj
              </NuxtLink>
              <button type="button" class="btn-add-to-cart" :disabled="product.stock === 0" @click="addToCart">
                Agregar al carrito
              </button>
            </div>
            <p class="product-whatsapp-note">{{ WHATSAPP_PRODUCT_NOTE }}</p>
            <div class="detail-experience detail-experience--gold">
              <p class="detail-experience-title">Tu Experiencia LUXTIMEE incluye:</p>
              <ul>
                <li v-for="item in LUXTIMEE_EXPERIENCE_ITEMS" :key="item.label">{{ item.label }}</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
