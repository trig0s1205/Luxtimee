<script setup lang="ts">
import type { PosCatalogFacetsDto, PosCatalogPageDto, PosCatalogWatchDto } from '@luxtime/shared';
import { extractApiErrorMessage } from '~/utils/api-error';
import { hasActiveCatalogFilters, safeCatalogItems } from '~/utils/pos-catalog';

const props = defineProps<{
  cartQtyById: Record<string, number>;
  paused?: boolean;
}>();

const emit = defineEmits<{
  add: [watch: PosCatalogWatchDto];
  previewClosed: [];
  refreshed: [items: PosCatalogWatchDto[]];
}>();

const PAGE_SIZE = 12;
const catalogRoot = ref<HTMLElement | null>(null);

const api = useApi();
const toast = useToast();

const loading = ref(false);
const silentBusy = ref(false);
const loadError = ref<string | null>(null);
const items = ref<PosCatalogWatchDto[]>([]);
const total = ref(0);
const page = ref(1);
const galleryWatch = ref<PosCatalogWatchDto | null>(null);
const search = ref('');
const brand = ref('');
const onlyInStock = ref(true);
const brands = ref<PosCatalogFacetsDto['brands']>([]);

let searchTimer: ReturnType<typeof setTimeout> | null = null;
let abort: AbortController | null = null;
let catalogGeneration = 0;

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)));
const rangeStart = computed(() => (total.value ? (page.value - 1) * PAGE_SIZE + 1 : 0));
const rangeEnd = computed(() => Math.min(total.value, page.value * PAGE_SIZE));
const searchActive = computed(() =>
  hasActiveCatalogFilters([search.value, brand.value, onlyInStock.value ? '' : 'todos']),
);

function buildQuery(nextPage: number) {
  return {
    page: nextPage,
    limit: PAGE_SIZE,
    search: search.value.trim() || undefined,
    brand: brand.value || undefined,
    inStock: onlyInStock.value ? 'true' : 'false',
  };
}

async function loadFacets() {
  try {
    const data = await api.get<PosCatalogFacetsDto>('/pos/catalog/facets');
    brands.value = data.brands ?? [];
  } catch {
    brands.value = [];
  }
}

async function loadPage(nextPage: number, opts?: { silent?: boolean }) {
  catalogGeneration += 1;
  const generation = catalogGeneration;
  abort?.abort();
  abort = new AbortController();
  if (!opts?.silent) {
    loading.value = true;
    loadError.value = null;
  } else {
    silentBusy.value = true;
  }
  try {
    const data = await api.get<PosCatalogPageDto>(
      '/pos/catalog',
      buildQuery(nextPage),
      { signal: abort.signal },
    );
    if (generation !== catalogGeneration) return;
    const list = safeCatalogItems<PosCatalogWatchDto>(data);
    page.value = Number(data?.page) || nextPage;
    total.value = Number(data?.total) || 0;
    items.value = list;
    if (opts?.silent) emit('refreshed', list);
  } catch (err: unknown) {
    if ((err as { name?: string })?.name === 'AbortError') return;
    if (opts?.silent) return;
    const message = extractApiErrorMessage(err, 'No se pudo cargar el catálogo.');
    loadError.value = message;
    items.value = [];
    toast.error(message);
  } finally {
    loading.value = false;
    silentBusy.value = false;
  }
}

async function reload() {
  page.value = 1;
  await loadPage(1);
}

async function goTo(next: number) {
  if (next < 1 || next > totalPages.value || next === page.value || loading.value) return;
  await loadPage(next);
  catalogRoot.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

let silentFlight: Promise<void> | null = null;

async function reloadSilent() {
  if (props.paused || document.hidden) return;
  if (silentFlight) return silentFlight;
  if (loading.value) return;
  silentFlight = loadPage(page.value, { silent: true }).finally(() => {
    silentFlight = null;
  });
  return silentFlight;
}

function onSearchInput() {
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    void reload();
  }, 300);
}

function onBrandChange() {
  void reload();
}

function onStockToggle() {
  void reload();
}

function cartQty(id: string) {
  return props.cartQtyById[id] ?? 0;
}

function closeGallery() {
  galleryWatch.value = null;
  emit('previewClosed');
}

defineExpose({
  reload,
  reloadSilent,
  previewOpen: galleryWatch,
});

onMounted(() => {
  void loadFacets();
  void loadPage(1);
});

onBeforeUnmount(() => {
  abort?.abort();
  if (searchTimer) clearTimeout(searchTimer);
});
</script>

<template>
  <div ref="catalogRoot" class="pos-catalog">
    <header class="pos-catalog__head">
      <div>
        <p class="pos-catalog__eyebrow">Punto de venta</p>
        <h1 class="pos-catalog__title">POS — Catálogo y Caja</h1>
        <p class="pos-catalog__range">Mostrando {{ rangeStart }}–{{ rangeEnd }} de {{ total }} relojes</p>
      </div>
      <button
        type="button"
        class="pos-catalog__refresh"
        :disabled="silentBusy || loading"
        @click="reloadSilent()"
      >
        {{ silentBusy ? 'Actualizando…' : 'Actualizar' }}
      </button>
    </header>

    <div class="pos-catalog__toolbar">
      <input
        v-model="search"
        class="pos-catalog__search"
        type="search"
        placeholder="Buscar por marca, modelo o SKU"
        aria-label="Buscar por marca, modelo o SKU"
        @input="onSearchInput"
        @keydown.enter.prevent="reload"
      >
      <label class="pos-catalog__brand">
        <span class="sr-only">Marca</span>
        <select v-model="brand" class="pos-catalog__select" @change="onBrandChange">
          <option value="">Marca: Todas</option>
          <option v-for="item in brands" :key="item.slug" :value="item.slug">
            {{ item.name }}
          </option>
        </select>
      </label>
      <label class="pos-catalog__stock">
        <input v-model="onlyInStock" type="checkbox" @change="onStockToggle">
        Solo con stock
      </label>
    </div>

    <div v-if="loading && !items.length" class="pos-catalog__state">
      <p class="admin-record-muted">Cargando catálogo…</p>
      <div class="pos-catalog__grid">
        <div v-for="n in 8" :key="n" class="pos-catalog__skeleton" />
      </div>
    </div>

    <div v-else-if="loadError" class="pos-catalog__state admin-record-empty">
      <p>{{ loadError }}</p>
      <button type="button" class="admin-record-btn admin-record-btn--primary" @click="reload">
        Reintentar
      </button>
    </div>

    <div v-else-if="!items.length" class="pos-catalog__state admin-record-empty">
      <p>No hay relojes{{ searchActive ? ' con estos filtros' : '' }}.</p>
    </div>

    <div v-else class="pos-catalog__grid">
      <AdminPosWatchCard
        v-for="watch in items"
        :key="watch.id"
        :watch="watch"
        :cart-qty="cartQty(watch.id)"
        @add="emit('add', watch)"
        @open-gallery="galleryWatch = watch"
      />
    </div>

    <UiPagination
      :page="page"
      :total-pages="totalPages"
      :disabled="loading"
      label="Páginas del catálogo"
      @update:page="goTo"
    />

    <AdminPosGalleryModal
      v-if="galleryWatch"
      :watch="galleryWatch"
      :cart-qty="cartQty(galleryWatch.id)"
      @close="closeGallery"
      @add="emit('add', galleryWatch); closeGallery()"
    />
  </div>
</template>

<style scoped>
.pos-catalog {
  display: grid;
  gap: 16px;
  min-width: 0;
  scroll-margin-top: 12px;
}

.pos-catalog__head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
}

.pos-catalog__eyebrow {
  margin: 0 0 4px;
  font-size: 11px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #8a7a62;
}

.pos-catalog__title {
  margin: 0;
  font-size: 1.55rem;
  font-weight: 650;
  color: #2b241c;
}

.pos-catalog__range {
  margin: 6px 0 0;
  font-size: 13px;
  color: #6f6458;
}

.pos-catalog__refresh {
  height: 40px;
  padding: 0 16px;
  border: 1px solid #e8e0d5;
  border-radius: 10px;
  background: #fff;
  color: #5c4318;
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  cursor: pointer;
}

.pos-catalog__toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  background: #fff;
  border: 1px solid #e8e0d5;
  border-radius: 14px;
}

.pos-catalog__search,
.pos-catalog__select {
  box-sizing: border-box;
  height: 42px;
  min-width: 0;
  border: 1px solid #e8e0d5;
  border-radius: 10px;
  background: #faf7f2;
  color: #2b241c;
  padding: 0 12px;
}

.pos-catalog__search {
  flex: 1 1 240px;
}

.pos-catalog__brand {
  flex: 0 0 180px;
}

.pos-catalog__select {
  width: 100%;
}

.pos-catalog__stock {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 42px;
  white-space: nowrap;
  color: #2b241c;
  font-size: 13px;
}

.pos-catalog__state {
  display: grid;
  gap: 0.75rem;
  justify-items: start;
}

.pos-catalog__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.pos-catalog__skeleton {
  height: 280px;
  border-radius: 14px;
  background: linear-gradient(90deg, #f3eee3, #e8e0d0, #f3eee3);
  background-size: 200% 100%;
  animation: shimmer 1.2s infinite;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
}

@media (max-width: 1100px) {
  .pos-catalog__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 700px) {
  .pos-catalog__head,
  .pos-catalog__toolbar {
    flex-direction: column;
    align-items: stretch;
  }

  .pos-catalog__brand,
  .pos-catalog__search {
    flex-basis: auto;
    width: 100%;
  }

  .pos-catalog__grid {
    grid-template-columns: 1fr;
  }
}

@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}
</style>
