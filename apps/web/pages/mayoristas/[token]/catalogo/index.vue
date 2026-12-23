<script setup lang="ts">
import type { WholesaleBestSellerDto } from '@luxtime/shared';
import { CATALOG_PAGE_SIZE, catalogRange, catalogTotalPages, parseCatalogPage } from '~/utils/catalog-pagination';

definePageMeta({ middleware: ['wholesale'] });

const { t } = useLocale();
const route = useRoute();
const router = useRouter();
const catalog = useCatalogData();
const cart = useWholesaleCartStore();
const { session, logout, fetchSession } = useWholesaleSession();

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
const MOBILE_COLS_PER_ROW = 3;
const mobileWatchRows = computed(() => {
  const rows: typeof watches.value[] = [];
  for (let i = 0; i < watches.value.length; i += MOBILE_COLS_PER_ROW) {
    rows.push(watches.value.slice(i, i + MOBILE_COLS_PER_ROW));
  }
  return rows;
});

useLiveRefresh(() => refresh(), { intervalMs: 0 });

onMounted(() => {
  cart.hydrate();
  void fetchSession();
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
  <div class="catalog-page wholesale-catalog-page">
    <section class="catalog-hero wholesale-catalog-hero">
      <p class="section-label">Acceso privado</p>
      <h1>Catálogo mayorista</h1>
      <p class="hero-tags" style="opacity:1;animation:none;margin-top:12px">
        Mín. 4 unidades · Precios mayorista
        <template v-if="!pending"> · {{ total }} relojes</template>
      </p>
      <p v-if="session" class="wholesale-catalog-hero__session">
        {{ session.name }}<template v-if="session.email"> · {{ session.email }}</template>
      </p>
    </section>

    <div class="catalog-mobile-bar">
      <label class="wholesale-sort-mobile">
        <span class="sr-only">{{ t('wholesaleCatalog.sortLabel') }}</span>
        <select v-model="sort" class="catalog-select" @change="resetPage">
          <option value="newest">{{ t('wholesaleCatalog.sortNewest') }}</option>
          <option value="best_sellers">{{ t('wholesaleCatalog.sortBest') }}</option>
        </select>
      </label>
      <button type="button" class="wholesale-logout-mobile" @click="onLogout">
        Salir
      </button>
      <div class="catalog-mobile-search-wrap">
        <svg class="catalog-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3-3" />
        </svg>
        <input
          v-model="searchInput"
          type="search"
          enterkeyhint="search"
          autocomplete="off"
          class="catalog-search-input"
          placeholder="Buscar marca, modelo o SKU"
          @input="onSearchInput"
        >
        <button
          v-if="searchInput"
          type="button"
          class="catalog-search-clear"
          aria-label="Limpiar búsqueda"
          @click="clearSearch"
        >
          ×
        </button>
      </div>
    </div>

    <div class="catalog-filter-container catalog-filter-desktop wholesale-filter-desktop">
      <div class="catalog-filters-row">
        <div class="catalog-field" :class="{ 'is-active': sort !== 'newest' }">
          <select v-model="sort" class="catalog-select" @change="resetPage">
            <option value="newest">{{ t('wholesaleCatalog.sortNewest') }}</option>
            <option value="best_sellers">{{ t('wholesaleCatalog.sortBest') }}</option>
          </select>
          <svg class="catalog-field-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </div>
      </div>
      <div class="catalog-search-field">
        <svg class="catalog-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3-3" />
        </svg>
        <input
          v-model="searchInput"
          type="search"
          enterkeyhint="search"
          autocomplete="off"
          class="catalog-search-input"
          placeholder="Buscar marca, modelo o SKU"
          @input="onSearchInput"
        >
        <button
          v-if="searchInput"
          type="button"
          class="catalog-search-clear"
          aria-label="Limpiar búsqueda"
          @click="clearSearch"
        >
          ×
        </button>
      </div>
      <button type="button" class="wholesale-catalog-logout" @click="onLogout">
        Cerrar acceso
      </button>
    </div>

    <div v-if="bestPending" class="best-skeleton" aria-hidden="true">
      <span /><span /><span /><span /><span /><span />
    </div>
    <WholesaleBestSellers v-else :items="bestSellers" />

    <section id="wholesale-grid" class="catalog-section">
      <p v-if="!pending && total > 0" class="catalog-range">{{ rangeLabel }}</p>

      <div v-if="pending" class="catalog-skeleton-wrap" aria-hidden="true">
        <div class="catalog-skeleton-grid catalog-skeleton-grid--desktop">
          <div v-for="i in 6" :key="i" class="catalog-skeleton-card" />
        </div>
        <div class="catalog-skeleton-mobile">
          <div v-for="r in 4" :key="r" class="catalog-skeleton-mobile-row">
            <div class="catalog-skeleton-card catalog-skeleton-card--peek" />
            <div class="catalog-skeleton-card catalog-skeleton-card--peek" />
            <div class="catalog-skeleton-card catalog-skeleton-card--peek" />
          </div>
        </div>
      </div>

      <p v-else-if="error" class="wholesale-catalog__status">No se pudo cargar el catálogo. Intenta de nuevo.</p>

      <template v-else-if="watches.length">
        <div class="catalog-grid catalog-grid--desktop">
          <CatalogWholesaleWatchCard
            v-for="watch in watches"
            :key="watch.id"
            :watch="watch"
            compact
          />
        </div>
        <div class="catalog-mobile-rows">
          <div
            v-for="(row, rowIndex) in mobileWatchRows"
            :key="`row-${rowIndex}`"
            class="catalog-mobile-row"
          >
            <div class="catalog-mobile-row__track">
              <div
                v-for="watch in row"
                :key="watch.id"
                class="catalog-mobile-row__item"
              >
                <CatalogWholesaleWatchCard :watch="watch" compact />
              </div>
            </div>
          </div>
        </div>
      </template>

      <p v-else class="wholesale-catalog__status">No hay relojes disponibles.</p>

      <UiPagination
        :page="page"
        :total-pages="totalPages"
        :disabled="pending"
        label="Paginación del catálogo mayorista"
        @update:page="goToPage"
      />
    </section>
  </div>
</template>

<style scoped>
.wholesale-catalog-page {
  overflow-x: clip;
}

.catalog-range {
  margin: 0 0 18px;
  font-family: var(--font-body);
  font-size: 12px;
  letter-spacing: 0.06em;
  color: var(--white-dim);
}

.catalog-mobile-bar {
  display: none;
  align-items: center;
  gap: 10px;
  padding: 0 16px 20px;
  background: var(--black);
}

.catalog-mobile-search-wrap {
  position: relative;
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
}

.catalog-mobile-search-wrap .catalog-search-input {
  width: 100%;
}

.catalog-skeleton-mobile {
  display: none;
}

.catalog-skeleton-grid--desktop {
  display: grid;
}

.catalog-skeleton-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24px;
}

.catalog-skeleton-card {
  aspect-ratio: 3 / 4;
  border-radius: 4px;
  background: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0.04) 0%,
    rgba(255, 255, 255, 0.09) 50%,
    rgba(255, 255, 255, 0.04) 100%
  );
  background-size: 200% 100%;
  animation: catalog-shimmer 1.2s ease-in-out infinite;
}

@keyframes catalog-shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

.wholesale-catalog-hero {
  padding: 96px 60px 16px;
}

.wholesale-catalog-hero h1 {
  font-size: clamp(28px, 4vw, 44px);
  margin-bottom: 8px;
}

.wholesale-catalog-hero__session {
  margin-top: 8px;
  font-size: 12px;
  color: var(--white-dim);
}

.wholesale-filter-desktop {
  align-items: center;
  padding-bottom: 16px;
}

.wholesale-catalog-logout,
.wholesale-logout-mobile {
  flex-shrink: 0;
  height: 44px;
  padding: 0 14px;
  border: 1px solid rgba(200, 169, 110, 0.3);
  background: transparent;
  color: var(--white-dim);
  font-size: 10px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  cursor: pointer;
}

.wholesale-sort-mobile {
  flex: 1;
  min-width: 0;
}

.wholesale-sort-mobile .catalog-select {
  width: 100%;
  height: 44px;
}

.best-skeleton {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 4px;
  padding: 0 16px 16px;
}

.best-skeleton span {
  display: block;
  aspect-ratio: 3 / 4;
  background: linear-gradient(90deg, rgba(255,255,255,0.04) 25%, rgba(255,255,255,0.09) 50%, rgba(255,255,255,0.04) 75%);
  background-size: 200% 100%;
  animation: best-shimmer 1.2s infinite;
}

@keyframes best-shimmer {
  from { background-position: 100% 0; }
  to { background-position: -100% 0; }
}

.wholesale-catalog__status {
  padding: 28px 0;
  font-size: 13px;
  color: var(--white-dim);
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

@media (min-width: 768px) {
  .best-skeleton {
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 2px;
    padding: 0 60px 20px;
  }
}

@media (max-width: 767px) {
  .wholesale-catalog-hero {
    padding: 72px 16px 12px;
  }

  .wholesale-filter-desktop {
    display: none !important;
  }

  .catalog-mobile-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    padding: 0 12px 16px;
  }

  .catalog-mobile-search-wrap {
    flex: 1 1 100%;
  }

  .catalog-search-input {
    height: 44px;
    font-size: 16px;
  }

  .catalog-skeleton-grid--desktop {
    display: none;
  }

  .catalog-skeleton-mobile {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .catalog-skeleton-mobile-row {
    display: flex;
    gap: 6px;
  }

  .catalog-skeleton-card--peek {
    flex: 1 1 0;
    min-width: 0;
  }
}

@media (min-width: 768px) {
  .catalog-mobile-bar {
    display: none;
  }
}
</style>
