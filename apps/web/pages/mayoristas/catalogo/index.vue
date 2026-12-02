<script setup lang="ts">
import type { WholesaleBestSellerDto } from '@luxtime/shared';
import { CATALOG_PAGE_SIZE, catalogRange, catalogTotalPages, parseCatalogPage } from '~/utils/catalog-pagination';

definePageMeta({ middleware: ['wholesale'] });

const { t } = useLocale();
const route = useRoute();
const router = useRouter();
const catalog = useCatalogData();
const cart = useWholesaleCartStore();
const { session, logout, isAuthed, loaded } = useWholesaleSession();

async function onLogout() {
  await logout();
  await navigateTo('/mayoristas');
}

const searchInput = ref('');
const searchQuery = ref('');
const page = ref(parseCatalogPage(route.query.page));
const sort = ref<'newest' | 'best_sellers'>('newest');
let searchDebounce: ReturnType<typeof setTimeout> | null = null;

function pageQuery(next: number) {
  const query = { ...route.query };
  if (next <= 1) delete query.page;
  else query.page = String(next);
  return query;
}

function resetPage() {
  if (page.value === 1 && route.query.page == null) return;
  page.value = 1;
  void router.replace({ query: pageQuery(1) });
}

function onSearchInput() {
  if (searchDebounce) clearTimeout(searchDebounce);
  searchDebounce = setTimeout(() => {
    searchQuery.value = searchInput.value;
    resetPage();
  }, 300);
}

function clearSearch() {
  searchInput.value = '';
  searchQuery.value = '';
  resetPage();
}

const wholesaleKey = computed(() => `wholesale-catalog-${searchQuery.value}-${page.value}-${sort.value}`);

const { data, pending, refresh, error } = await useAsyncData(
  wholesaleKey,
  () => catalog.listWholesaleCatalog({
    page: page.value,
    limit: CATALOG_PAGE_SIZE,
    sort: sort.value,
    available: 'true',
    search: searchQuery.value.trim() || undefined,
  }),
  { server: false, watch: [wholesaleKey] },
);

const {
  data: bestData,
  pending: bestPending,
} = await useAsyncData(
  'wholesale-best-sellers',
  () => catalog.listWholesaleBestSellers(90, 24),
  { server: false, default: () => [] as WholesaleBestSellerDto[] },
);

const bestSellers = computed(() => bestData.value ?? []);
const watches = computed(() => data.value?.data ?? []);
const total = computed(() => data.value?.total ?? 0);
const totalPages = computed(() => catalogTotalPages(total.value));
const range = computed(() => catalogRange(page.value, total.value));
const rangeLabel = computed(() => `Mostrando ${range.value.start}–${range.value.end} de ${range.value.total} relojes`);

useLiveRefresh(() => refresh(), { intervalMs: 0 });

watch([loaded, isAuthed], ([ready, authed]) => {
  if (ready && authed) refresh();
});

onMounted(() => {
  cart.hydrate();
});

function goToPage(next: number) {
  const safe = Math.min(totalPages.value, Math.max(1, next));
  if (safe === page.value) return;
  page.value = safe;
  void router.push({ query: pageQuery(safe) });
}

watch(() => route.query.page, (raw) => {
  const parsed = parseCatalogPage(raw);
  const rawText = Array.isArray(raw) ? raw[0] : raw;
  if (rawText != null && String(rawText) !== String(parsed)) {
    void router.replace({ query: pageQuery(parsed) });
  }
  if (page.value !== parsed) page.value = parsed;
}, { immediate: true });

watch(page, (next, prev) => {
  if (next === prev || !import.meta.client) return;
  document.getElementById('wholesale-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

watch(data, (result) => {
  if (!result || pending.value) return;
  const last = catalogTotalPages(result.total);
  if (page.value > last) {
    page.value = last;
    void router.replace({ query: pageQuery(last) });
  }
});

</script>

<template>
  <div class="mayoristas-page wholesale-catalog">
    <header class="wholesale-catalog__toolbar">
      <div class="wholesale-catalog__intro">
        <p class="manifesto-tag">Acceso privado</p>
        <div class="wholesale-catalog__title-row">
          <h1>Catálogo mayorista</h1>
          <button type="button" class="wholesale-catalog__logout" @click="onLogout">
            Cerrar acceso
          </button>
        </div>
        <p v-if="session" class="wholesale-catalog__session">
          {{ session.name }} · {{ session.email }}
        </p>
      </div>

      <div class="wholesale-catalog__meta">
        <span class="wholesale-chip">Mín. 4 unidades</span>
        <span class="wholesale-chip">Precios mayorista</span>
        <span v-if="!pending" class="wholesale-chip wholesale-chip--gold">{{ total }} relojes</span>
      </div>

      <label class="wholesale-sort">
        <span>{{ t('wholesaleCatalog.sortLabel') }}</span>
        <select v-model="sort" @change="resetPage">
          <option value="newest">{{ t('wholesaleCatalog.sortNewest') }}</option>
          <option value="best_sellers">{{ t('wholesaleCatalog.sortBest') }}</option>
        </select>
      </label>

      <div class="wholesale-search-wrap">
        <svg class="wholesale-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3-3" />
        </svg>
        <input
          v-model="searchInput"
          type="search"
          class="wholesale-search-input"
          placeholder="Buscar por marca, modelo o SKU..."
          @input="onSearchInput"
        >
        <button
          v-if="searchInput"
          type="button"
          class="wholesale-search-clear"
          aria-label="Limpiar búsqueda"
          @click="clearSearch"
        >
          ×
        </button>
      </div>
    </header>

    <div v-if="bestPending" class="best-skeleton" aria-hidden="true">
      <span /><span /><span /><span />
    </div>
    <WholesaleBestSellers v-else :items="bestSellers" />

    <div v-if="pending" class="wholesale-catalog__status">Cargando catálogo...</div>
    <p v-else-if="error" class="wholesale-catalog__status">No se pudo cargar el catálogo. Intenta de nuevo.</p>

    <template v-else-if="watches.length">
      <p v-if="total > 0" id="wholesale-grid" class="catalog-range">{{ rangeLabel }}</p>
      <div class="wholesale-catalog-grid">
        <CatalogWholesaleWatchCard
          v-for="watch in watches"
          :key="watch.id"
          :watch="watch"
          compact
        />
      </div>

      <UiPagination
        :page="page"
        :total-pages="totalPages"
        :disabled="pending"
        label="Paginación del catálogo mayorista"
        @update:page="goToPage"
      />
    </template>

    <p v-else class="wholesale-catalog__status">No hay relojes disponibles.</p>
  </div>
</template>

<style scoped>
.wholesale-catalog {
  max-width: 1320px;
  margin: 0 auto;
  padding: 20px 20px 48px;
  overflow-x: clip;
}

.wholesale-catalog__toolbar {
  display: grid;
  gap: 14px;
  padding-bottom: 18px;
  margin-bottom: 18px;
  border-bottom: 1px solid rgba(200, 169, 110, 0.14);
}

.wholesale-catalog__intro {
  display: grid;
  gap: 6px;
}

.wholesale-catalog__title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.wholesale-catalog__title-row h1 {
  font-family: var(--font-display);
  font-size: clamp(24px, 3.5vw, 34px);
  font-weight: 400;
  line-height: 1.1;
  color: var(--white);
}

.wholesale-catalog__session {
  font-size: 12px;
  color: rgba(20, 20, 20, 0.55);
}

.wholesale-catalog__logout {
  flex-shrink: 0;
  padding: 8px 12px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: transparent;
  color: rgba(20, 20, 20, 0.72);
  font-size: 10px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  cursor: pointer;
  transition: border-color 0.2s, color 0.2s;
}

.wholesale-catalog__logout:hover {
  border-color: rgba(200, 169, 110, 0.45);
  color: var(--gold, #c8a96e);
}

.wholesale-catalog__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.wholesale-chip {
  padding: 5px 10px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  font-size: 10px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: rgba(20, 20, 20, 0.72);
}

.wholesale-chip--gold {
  border-color: rgba(200, 169, 110, 0.35);
  color: var(--gold, #c8a96e);
}

.wholesale-search-wrap {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
}

.wholesale-search-icon {
  position: absolute;
  left: 14px;
  width: 16px;
  height: 16px;
  color: rgba(20, 20, 20, 0.45);
  pointer-events: none;
}

.wholesale-search-input {
  width: 100%;
  padding: 11px 40px;
  background: rgba(255, 255, 255, 0.95);
  border: 1px solid rgba(20, 20, 20, 0.12);
  color: var(--white, #141414);
  font-family: var(--font-body);
  font-size: 13px;
  outline: none;
  transition: border-color 0.2s;
}

.wholesale-search-input:focus {
  border-color: rgba(200, 169, 110, 0.45);
}

.wholesale-search-clear {
  position: absolute;
  right: 12px;
  background: transparent;
  border: none;
  color: rgba(20, 20, 20, 0.45);
  font-size: 18px;
  cursor: pointer;
}

.wholesale-sort {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 12px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: rgba(20, 20, 20, 0.62);
}

.wholesale-sort select {
  border: 1px solid rgba(200, 169, 110, 0.4);
  background: transparent;
  color: inherit;
  padding: 8px 10px;
  font-size: 13px;
  text-transform: none;
  letter-spacing: 0;
}

.best-skeleton {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 28px;
}

.best-skeleton span {
  display: block;
  height: 220px;
  background: linear-gradient(90deg, #f3ead8 25%, #efe2c8 50%, #f3ead8 75%);
  background-size: 200% 100%;
  animation: best-shimmer 1.2s infinite;
}

@keyframes best-shimmer {
  from { background-position: 100% 0; }
  to { background-position: -100% 0; }
}

.wholesale-catalog-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.wholesale-catalog__status {
  padding: 28px 0;
  font-size: 13px;
  color: rgba(20, 20, 20, 0.55);
}

.catalog-range {
  margin: 0 0 14px;
  font-size: 12px;
  letter-spacing: 0.04em;
  color: rgba(20, 20, 20, 0.55);
}

@media (min-width: 900px) {
  .best-skeleton {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

@media (min-width: 1024px) {
  .wholesale-catalog {
    padding: 24px 32px 56px;
  }

  .best-skeleton {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }

  .wholesale-catalog-grid {
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 14px;
  }
}

@media (max-width: 640px) {
  .wholesale-catalog__title-row {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
