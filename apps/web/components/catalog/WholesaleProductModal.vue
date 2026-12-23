<script setup lang="ts">
import type { WatchPublicDto } from '@luxtime/shared';
import { formatCop } from '~/utils/format';

const { open, slug, closeProduct } = useWholesaleProductModal();
useBodyScrollLock(open);
const catalog = useCatalogData();
const cart = useWholesaleCartStore();
const analytics = useAnalytics();
const { product: productPath } = useWholesalePaths();
const { catalog: offers } = useWholesaleQuote();
const { watchPrimaryImage, watchSecondaryImage } = useMediaUrl();

const product = ref<WatchPublicDto | null>(null);
const loading = ref(false);
const qty = ref(1);
const selected = reactive<Record<string, number>>({});

watch(slug, async (s) => {
  qty.value = 1;
  Object.keys(selected).forEach((key) => {
    delete selected[key];
  });
  if (!s) {
    product.value = null;
    return;
  }
  loading.value = true;
  try {
    product.value = await catalog.getWholesaleBySlug(s);
  } catch {
    product.value = null;
    closeProduct();
  } finally {
    loading.value = false;
  }
});

const extraTotal = computed(() => {
  const extras = offers.value?.extras ?? [];
  return extras.reduce((sum, extra) => sum + extra.price * (selected[extra.id] ?? 0), 0);
});

const displayPrice = computed(() => {
  const base = product.value?.wholesalePrice ?? product.value?.retailPrice ?? 0;
  return base + extraTotal.value;
});

function setQty(next: number) {
  const stock = product.value?.stock ?? 1;
  qty.value = Math.min(stock, Math.max(1, next));
}

function onExtraChange(extra: { extraId: string; quantity: number }) {
  selected[extra.extraId] = extra.quantity;
}

function addToCart() {
  if (!product.value) return;
  const picked = (offers.value?.extras ?? [])
    .filter((extra) => (selected[extra.id] ?? 0) > 0)
    .map((extra) => ({
      extraId: extra.id,
      name: extra.name,
      quantity: selected[extra.id] ?? 0,
    }));
  cart.addFromWatch(product.value, qty.value, picked);
  analytics.track('add_to_cart', { slug: product.value.slug, channel: 'wholesale' });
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
      class="product-detail-modal wholesale-product-modal"
      @click="onOverlayClick"
    >
      <div class="product-detail-content product-detail-content--scroll">
        <UiModalHeader
          show-back
          show-close
          back-label="Volver"
          @back="closeProduct"
          @close="closeProduct"
        />
        <div class="product-detail-body">
          <div v-if="loading" class="detail-wrapper detail-wrapper--skeleton" aria-busy="true">
            <div class="detail-skeleton-image storefront-shimmer" />
            <div class="detail-skeleton-info">
              <div class="detail-skeleton-line storefront-shimmer w-28" />
              <div class="detail-skeleton-line storefront-shimmer w-full" />
              <div class="detail-skeleton-line storefront-shimmer w-3/5" />
            </div>
          </div>
          <div v-else-if="product" class="detail-wrapper detail-wrapper--loaded">
            <div class="detail-image-col">
              <CatalogProductGallery
                fluid
                :front-url="watchPrimaryImage(product)"
                :back-url="watchSecondaryImage(product)"
                :alt="`${product.brand.name} ${product.model}`"
              />
            </div>
            <div class="detail-info-col">
              <p class="detail-category">{{ product.brand.name }}</p>
              <h2 class="detail-title">{{ product.model }}</h2>
              <p class="detail-ref">
                <template v-if="product.movementType">{{ product.movementType }} · </template>
                Ref. {{ product.reference || product.slug }}
              </p>
              <p class="detail-price">{{ formatCop(displayPrice) }}</p>
              <p class="wholesale-modal-meta">Precio mayorista · Stock {{ product.stock }}</p>
              <p
                v-if="product.wholesalePrice && product.wholesalePrice !== product.retailPrice"
                class="wholesale-modal-retail"
              >
                P.V.P.: {{ formatCop(product.retailPrice) }}
              </p>
              <WholesaleExtraPicker
                class="wholesale-modal-extras"
                :extras="offers?.extras ?? []"
                :selected="Object.entries(selected).map(([extraId, quantity]) => ({ extraId, quantity }))"
                @change="onExtraChange"
              />
              <p v-if="product.description" class="wholesale-modal-desc">{{ product.description }}</p>
              <div class="detail-actions detail-actions--desktop">
                <div class="detail-qty" role="group" aria-label="Cantidad">
                  <button type="button" class="detail-qty__btn" aria-label="Quitar" @click="setQty(qty - 1)">−</button>
                  <span class="detail-qty__value">{{ qty }}</span>
                  <button type="button" class="detail-qty__btn" aria-label="Sumar" @click="setQty(qty + 1)">+</button>
                </div>
                <button type="button" class="btn-add-to-cart" :disabled="product.stock === 0" @click="addToCart">
                  Agregar al carrito
                </button>
              </div>
              <NuxtLink :to="productPath(product.slug)" class="wholesale-modal-full" @click="closeProduct">
                Ver ficha completa
              </NuxtLink>
            </div>
          </div>
        </div>
        <div v-if="product && !loading" class="detail-sticky-bar">
          <div class="detail-qty" role="group" aria-label="Cantidad">
            <button type="button" class="detail-qty__btn" aria-label="Quitar" @click="setQty(qty - 1)">−</button>
            <span class="detail-qty__value">{{ qty }}</span>
            <button type="button" class="detail-qty__btn" aria-label="Sumar" @click="setQty(qty + 1)">+</button>
          </div>
          <button type="button" class="btn-add-to-cart" :disabled="product.stock === 0" @click="addToCart">
            Agregar
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
