<script setup lang="ts">
import type { BrandDto, CategoryDto, MechanismDto, PaginatedResponse, WatchPublicDto } from '@luxtime/shared';
import { normalizeGender, resolveCatalogRouteQuery, sanitizeCatalogQuery } from '~/utils/catalog-filters';
import { nextCatalogSearchQuery, readCatalogQ } from '~/utils/catalog-search-query';
import { filterMockCatalog, isLocalCatalogBase } from '~/utils/mock-catalog';
import { STOREFRONT_CACHE_MS } from '~/utils/storefront-cache';

const route = useRoute();
const router = useRouter();
const apiBase = useApiBaseUrl();
const { observe } = useRevealObserver();
const { t } = useLocale();

const DESKTOP_PAGE_SIZE = 30;
const MOBILE_ROWS_PER_PAGE = 10;
const MOBILE_COLS_PER_ROW = 7;
const MOBILE_PAGE_SIZE = MOBILE_ROWS_PER_PAGE * MOBILE_COLS_PER_ROW;
const GENDER_OPTIONS = ['Hombre', 'Mujer', 'Unisex'] as const;
const FILTER_NONE = '';

type CatalogSort = 'newest' | 'oldest' | 'price_asc' | 'price_desc';

const brand = ref(FILTER_NONE);
const movement = ref(FILTER_NONE);
const category = ref(FILTER_NONE);
const gender = ref(FILTER_NONE);
const minPrice = ref('');
const maxPrice = ref('');
const sort = ref<CatalogSort>('newest');
const initialSearch = readCatalogQ(route.query as Record<string, unknown>);
const searchQuery = ref(initialSearch);
const debouncedSearch = ref(initialSearch);
const loadPages = ref(1);
const mobilePage = ref(1);
const isMobileCatalog = ref(false);

function syncMobileCatalog() {
  if (!import.meta.client) return;
  const next = window.matchMedia('(max-width: 768px)').matches;
  if (next !== isMobileCatalog.value) {
    isMobileCatalog.value = next;
    resetCatalogPaging();
    scheduleRefresh();
  } else {
    isMobileCatalog.value = next;
  }
}

const catalogPageLabel = computed(() =>
  t('catalog.pageOf')
    .replace('{current}', String(mobilePage.value))
    .replace('{total}', String(mobileTotalPages.value)),
);

function resetCatalogPaging() {
  loadPages.value = 1;
  mobilePage.value = 1;
}

const shellLazy = import.meta.client;

const brandsAsync = useCachedAsyncData('catalog-brands', () =>
  $fetch<BrandDto[]>(`${apiBase}/brands/public`).catch(() => []),
  { lazy: shellLazy, staleTime: STOREFRONT_CACHE_MS.static },
);

const categoriesAsync = useCachedAsyncData('catalog-categories', () =>
  $fetch<CategoryDto[]>(`${apiBase}/categories/public`).catch(() => []),
  { lazy: shellLazy, staleTime: STOREFRONT_CACHE_MS.static },
);

const mechanismsAsync = useCachedAsyncData('catalog-mechanisms', () =>
  $fetch<MechanismDto[]>(`${apiBase}/mechanisms/public`).catch(() => []),
  { lazy: shellLazy, staleTime: STOREFRONT_CACHE_MS.static },
);

const { data: brands } = brandsAsync;
const { data: categories } = categoriesAsync;
const { data: mechanismsData } = mechanismsAsync;

const movements = computed(() => mechanismsData.value ?? []);

function buildCatalogParams() {
  const page = isMobileCatalog.value ? mobilePage.value : 1;
  const limit = isMobileCatalog.value
    ? MOBILE_PAGE_SIZE
    : DESKTOP_PAGE_SIZE * loadPages.value;

  return sanitizeCatalogQuery({
    sort: sort.value,
    page,
    limit,
    brand: brand.value || undefined,
    movement: movement.value || undefined,
    category: category.value || undefined,
    gender: gender.value ? normalizeGender(gender.value) : undefined,
    minPrice: minPrice.value !== '' && !Number.isNaN(Number(minPrice.value)) ? Number(minPrice.value) : undefined,
    maxPrice: maxPrice.value !== '' && !Number.isNaN(Number(maxPrice.value)) ? Number(maxPrice.value) : undefined,
    search: debouncedSearch.value.trim() || undefined,
  });
}

const catalogKey = computed(() => `catalog-products-v2-${JSON.stringify(buildCatalogParams())}`);

const catalogAsync = useCachedAsyncData<PaginatedResponse<WatchPublicDto>>(
  catalogKey,
  () =>
    $fetch<PaginatedResponse<WatchPublicDto>>(`${apiBase}/catalog`, {
      query: buildCatalogParams(),
    }).catch((error) => {
      console.error('[catalog] no se pudo cargar el catálogo', error);
      if (isLocalCatalogBase(apiBase)) return filterMockCatalog(buildCatalogParams());
      return { data: [], total: 0, page: 1, limit: DESKTOP_PAGE_SIZE };
    }),
  {
    lazy: shellLazy,
    default: (): PaginatedResponse<WatchPublicDto> => ({ data: [], total: 0, page: 1, limit: DESKTOP_PAGE_SIZE }),
    staleTime: STOREFRONT_CACHE_MS.catalog,
    watch: [catalogKey],
  },
);

const { data: catalogResult, pending, refresh } = catalogAsync;

useLiveRefresh(() => refresh(), { intervalMs: 0 });

await Promise.all([brandsAsync, categoriesAsync, mechanismsAsync, catalogAsync]);

const products = computed(() => catalogResult.value?.data ?? []);
const total = computed(() => catalogResult.value?.total ?? 0);
const hasMore = computed(() => !isMobileCatalog.value && products.value.length < total.value);

const mobileTotalPages = computed(() =>
  Math.max(1, Math.ceil(total.value / MOBILE_PAGE_SIZE)),
);

const mobileProductRows = computed(() => {
  const rows: WatchPublicDto[][] = [];
  for (let i = 0; i < products.value.length; i += MOBILE_COLS_PER_ROW) {
    rows.push(products.value.slice(i, i + MOBILE_COLS_PER_ROW));
  }
  return rows.slice(0, MOBILE_ROWS_PER_PAGE);
});
const isInitialLoad = computed(() => pending.value && products.value.length === 0);
const hasActiveFilters = computed(() =>
  !!brand.value
  || !!movement.value
  || !!category.value
  || !!gender.value
  || minPrice.value !== ''
  || maxPrice.value !== ''
  || sort.value !== 'newest'
  || debouncedSearch.value.trim().length > 0,
);

const activeFilterCount = computed(() => [
  brand.value,
  movement.value,
  category.value,
  gender.value,
  minPrice.value !== '' ? minPrice.value : '',
  maxPrice.value !== '' ? maxPrice.value : '',
  sort.value !== 'newest' ? sort.value : '',
].filter(Boolean).length);

const filterDrawerOpen = ref(false);

let searchTimer: ReturnType<typeof setTimeout> | null = null;
let refreshTimer: ReturnType<typeof setTimeout> | null = null;
let skipFilterWatch = false;

function scheduleRefresh() {
  if (refreshTimer) clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => {
    refresh();
  }, 0);
}

function onFilterChange() {
  if (skipFilterWatch) return;
  resetCatalogPaging();
  scheduleRefresh();
}

function commitSearch(term: string) {
  debouncedSearch.value = term;
  resetCatalogPaging();
  const next = nextCatalogSearchQuery(route.query as Record<string, unknown>, term);
  const currentQ = readCatalogQ(route.query as Record<string, unknown>).trim();
  const pageSame = String(route.query.page ?? '') === String(next.page ?? '');
  if (currentQ !== term.trim() || !pageSame || typeof route.query.search === 'string') {
    void router.replace({ query: next });
  }
  scheduleRefresh();
}

function onSearchInput() {
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    commitSearch(searchQuery.value);
  }, 300);
}

function loadMore() {
  loadPages.value += 1;
  scheduleRefresh();
}

function clearSearch() {
  if (searchTimer) clearTimeout(searchTimer);
  searchQuery.value = '';
  commitSearch('');
}

function clearFilters() {
  skipFilterWatch = true;
  brand.value = FILTER_NONE;
  movement.value = FILTER_NONE;
  category.value = FILTER_NONE;
  gender.value = FILTER_NONE;
  minPrice.value = '';
  maxPrice.value = '';
  sort.value = 'newest';
  searchQuery.value = '';
  debouncedSearch.value = '';
  resetCatalogPaging();
  skipFilterWatch = false;
  if (readCatalogQ(route.query as Record<string, unknown>) || route.query.page) {
    const next = nextCatalogSearchQuery(route.query as Record<string, unknown>, '');
    void router.replace({ query: next });
  }
  scheduleRefresh();
}

function goMobilePage(next: number) {
  const safe = Math.min(mobileTotalPages.value, Math.max(1, next));
  if (safe === mobilePage.value) return;
  mobilePage.value = safe;
  scheduleRefresh();
  if (import.meta.client) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

watch([brand, movement, category, gender, minPrice, maxPrice, sort], onFilterChange);

watch(() => route.query, (query) => {
  const preset = resolveCatalogRouteQuery(query as Record<string, unknown>);
  const search = readCatalogQ(query as Record<string, unknown>);
  if (!preset.category && search === debouncedSearch.value) return;
  skipFilterWatch = true;
  if (preset.category) category.value = preset.category;
  if (search !== debouncedSearch.value) {
    searchQuery.value = search;
    debouncedSearch.value = search;
  }
  skipFilterWatch = false;
  resetCatalogPaging();
  scheduleRefresh();
}, { immediate: true });

watch(pending, (isPending) => {
  if (!isPending) nextTick(() => observe());
});

watch(products, () => {
  nextTick(() => observe());
});

onMounted(() => {
  syncMobileCatalog();
  window.addEventListener('resize', syncMobileCatalog, { passive: true });
  if (!products.value.length) void refresh();
  nextTick(() => observe());
});

onUnmounted(() => {
  if (import.meta.client) window.removeEventListener('resize', syncMobileCatalog);
});

</script>

<template>
  <div class="catalog-page">
    <section class="catalog-hero">
      <p class="section-label">{{ t('catalog.label') }}</p>
      <h1>{{ t('catalog.title') }}</h1>
      <p class="hero-tags" style="opacity:1;animation:none;margin-top:12px">
        Elegance · Presence · Style · {{ total }} {{ t('catalog.modelsAvailable') }}
      </p>
    </section>

    <div class="catalog-mobile-bar">
        <button
          type="button"
          class="catalog-mobile-filter-btn"
          :class="{ 'has-active': activeFilterCount > 0 }"
          @click="filterDrawerOpen = true"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <path d="M4 6h16M7 12h10M10 18h4" stroke-linecap="round" />
          </svg>
          Filtros
          <span v-if="activeFilterCount > 0" class="catalog-mobile-filter-badge">{{ activeFilterCount }}</span>
        </button>

        <button
          v-if="activeFilterCount > 0"
          type="button"
          class="catalog-filter-reset catalog-filter-reset--mobile"
          :aria-label="t('catalog.clearFilters')"
          @click="clearFilters"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <path d="M4 12a8 8 0 0113.7-5.7M20 12a8 8 0 01-13.7 5.7" stroke-linecap="round" />
            <path d="M16 6h4V2M8 18H4v4" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>

        <div class="catalog-mobile-search-wrap">
          <svg class="catalog-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3-3" />
          </svg>
          <input
            v-model="searchQuery"
            type="search"
            enterkeyhint="search"
            autocomplete="off"
            class="catalog-search-input"
            :placeholder="t('catalog.searchPlaceholder')"
            @input="onSearchInput"
          >
          <button
            v-if="searchQuery"
            type="button"
            class="catalog-search-clear"
            :aria-label="t('catalog.clearSearch')"
            @click="clearSearch"
          >
            ×
          </button>
        </div>
      </div>

      <!-- Desktop: inline filter row -->
      <div class="catalog-filter-container catalog-filter-desktop">
        <div v-if="activeFilterCount > 0" class="catalog-filter-reset-wrap">
          <button
            type="button"
            class="catalog-filter-reset"
            :aria-label="t('catalog.clearFilters')"
            @click="clearFilters"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <path d="M4 12a8 8 0 0113.7-5.7M20 12a8 8 0 01-13.7 5.7" stroke-linecap="round" />
              <path d="M16 6h4V2M8 18H4v4" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            <span>{{ t('catalog.resetFilters') }}</span>
          </button>
        </div>

        <div class="catalog-filters-row">
          <div class="catalog-field" :class="{ 'is-active': !!brand }">
            <select v-model="brand" class="catalog-select">
              <option value="" disabled hidden>{{ t('catalog.brand') }}</option>
              <option v-for="b in brands" :key="b.id" :value="b.slug">{{ b.name }}</option>
            </select>
            <svg class="catalog-field-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </div>

          <div class="catalog-field" :class="{ 'is-active': !!movement }">
            <select v-model="movement" class="catalog-select">
              <option value="" disabled hidden>{{ t('catalog.movement') }}</option>
              <option v-for="m in movements" :key="m.id" :value="m.name">{{ m.name }}</option>
            </select>
            <svg class="catalog-field-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </div>

          <div class="catalog-field" :class="{ 'is-active': !!category }">
            <select v-model="category" class="catalog-select">
              <option value="" disabled hidden>{{ t('catalog.style') }}</option>
              <option v-for="c in categories" :key="c.id" :value="c.slug">{{ c.name }}</option>
            </select>
            <svg class="catalog-field-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </div>

          <div class="catalog-field" :class="{ 'is-active': !!gender }">
            <select v-model="gender" class="catalog-select">
              <option value="" disabled hidden>{{ t('catalog.gender') }}</option>
              <option v-for="g in GENDER_OPTIONS" :key="g" :value="g">{{ g }}</option>
            </select>
            <svg class="catalog-field-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </div>

          <div class="catalog-field" :class="{ 'is-active': sort !== 'newest' }">
            <select v-model="sort" class="catalog-select">
              <option value="newest">{{ t('catalog.newest') }}</option>
              <option value="oldest">{{ t('catalog.oldest') }}</option>
              <option value="price_asc">{{ t('catalog.priceAsc') }}</option>
              <option value="price_desc">{{ t('catalog.priceDesc') }}</option>
            </select>
            <svg class="catalog-field-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </div>

          <div class="catalog-price-pair">
            <div class="catalog-field" :class="{ 'is-active': minPrice !== '' }">
              <input
                v-model="minPrice"
                type="number"
                min="0"
                class="catalog-select catalog-price-input"
                :placeholder="t('catalog.minPrice')"
              >
            </div>

            <div class="catalog-field" :class="{ 'is-active': maxPrice !== '' }">
              <input
                v-model="maxPrice"
                type="number"
                min="0"
                class="catalog-select catalog-price-input"
                :placeholder="t('catalog.maxPrice')"
              >
            </div>
          </div>

        </div>

        <div class="catalog-search-field">
          <svg class="catalog-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3-3" />
          </svg>
          <input
            v-model="searchQuery"
            type="search"
            enterkeyhint="search"
            autocomplete="off"
            class="catalog-search-input"
            :placeholder="t('catalog.searchPlaceholder')"
            @input="onSearchInput"
          >
          <button
            v-if="searchQuery"
            type="button"
            class="catalog-search-clear"
            :aria-label="t('catalog.clearSearch')"
            @click="clearSearch"
          >
            ×
          </button>
        </div>
      </div>

      <!-- Mobile filter drawer -->
      <Teleport to="body">
        <Transition name="drawer">
          <div v-if="filterDrawerOpen" class="catalog-filter-drawer-overlay" @click.self="filterDrawerOpen = false">
            <div class="catalog-filter-drawer">
              <div class="catalog-filter-drawer__head">
                <span class="catalog-filter-drawer__title">Filtros</span>
                <div class="catalog-filter-drawer__head-actions">
                  <button
                    v-if="activeFilterCount > 0"
                    type="button"
                    class="catalog-filter-reset catalog-filter-reset--drawer"
                    @click="clearFilters"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
                      <path d="M4 12a8 8 0 0113.7-5.7M20 12a8 8 0 01-13.7 5.7" stroke-linecap="round" />
                      <path d="M16 6h4V2M8 18H4v4" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                    <span>{{ t('catalog.resetFilters') }}</span>
                  </button>
                  <button
                    type="button"
                    class="catalog-filter-drawer__close"
                    aria-label="Cerrar filtros"
                    @click="filterDrawerOpen = false"
                  >
                    ×
                  </button>
                </div>
              </div>

              <div class="catalog-filter-drawer__body">
                <div class="catalog-drawer-field" :class="{ 'is-active': !!brand }">
                  <label class="catalog-drawer-label">{{ t('catalog.brand') }}</label>
                  <div class="catalog-field">
                    <select v-model="brand" class="catalog-select">
                      <option value="">Todas</option>
                      <option v-for="b in brands" :key="b.id" :value="b.slug">{{ b.name }}</option>
                    </select>
                    <svg class="catalog-field-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </div>
                </div>

                <div class="catalog-drawer-field" :class="{ 'is-active': !!movement }">
                  <label class="catalog-drawer-label">{{ t('catalog.movement') }}</label>
                  <div class="catalog-field">
                    <select v-model="movement" class="catalog-select">
                      <option value="">Todos</option>
                      <option v-for="m in movements" :key="m.id" :value="m.name">{{ m.name }}</option>
                    </select>
                    <svg class="catalog-field-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </div>
                </div>

                <div class="catalog-drawer-field" :class="{ 'is-active': !!category }">
                  <label class="catalog-drawer-label">{{ t('catalog.style') }}</label>
                  <div class="catalog-field">
                    <select v-model="category" class="catalog-select">
                      <option value="">Todos</option>
                      <option v-for="c in categories" :key="c.id" :value="c.slug">{{ c.name }}</option>
                    </select>
                    <svg class="catalog-field-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </div>
                </div>

                <div class="catalog-drawer-field" :class="{ 'is-active': !!gender }">
                  <label class="catalog-drawer-label">{{ t('catalog.gender') }}</label>
                  <div class="catalog-field">
                    <select v-model="gender" class="catalog-select">
                      <option value="">Todos</option>
                      <option v-for="g in GENDER_OPTIONS" :key="g" :value="g">{{ g }}</option>
                    </select>
                    <svg class="catalog-field-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </div>
                </div>

                <div class="catalog-drawer-field" :class="{ 'is-active': sort !== 'newest' }">
                  <label class="catalog-drawer-label">Ordenar</label>
                  <div class="catalog-field">
                    <select v-model="sort" class="catalog-select">
                      <option value="newest">{{ t('catalog.newest') }}</option>
                      <option value="oldest">{{ t('catalog.oldest') }}</option>
                      <option value="price_asc">{{ t('catalog.priceAsc') }}</option>
                      <option value="price_desc">{{ t('catalog.priceDesc') }}</option>
                    </select>
                    <svg class="catalog-field-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </div>
                </div>

                <div class="catalog-drawer-price-row">
                  <div class="catalog-drawer-field" :class="{ 'is-active': minPrice !== '' }">
                    <label class="catalog-drawer-label">{{ t('catalog.minPrice') }}</label>
                    <input v-model="minPrice" type="number" min="0" class="catalog-select catalog-price-input" :placeholder="t('catalog.minPrice')">
                  </div>
                  <div class="catalog-drawer-field" :class="{ 'is-active': maxPrice !== '' }">
                    <label class="catalog-drawer-label">{{ t('catalog.maxPrice') }}</label>
                    <input v-model="maxPrice" type="number" min="0" class="catalog-select catalog-price-input" :placeholder="t('catalog.maxPrice')">
                  </div>
                </div>
              </div>

              <div class="catalog-filter-drawer__foot">
                <button type="button" class="catalog-drawer-apply" @click="filterDrawerOpen = false">
                  Ver {{ total }} resultado{{ total !== 1 ? 's' : '' }}
                </button>
              </div>
            </div>
          </div>
        </Transition>
      </Teleport>

      <section class="catalog-section" :class="{ 'catalog-results--settled': hasActiveFilters }">
        <div v-if="isInitialLoad" class="catalog-skeleton-wrap" aria-hidden="true">
          <div class="catalog-skeleton-grid catalog-skeleton-grid--desktop">
            <div v-for="i in 6" :key="i" class="catalog-skeleton-card" />
          </div>
          <div class="catalog-skeleton-mobile">
            <div v-for="r in MOBILE_ROWS_PER_PAGE" :key="r" class="catalog-skeleton-mobile-row">
              <div class="catalog-skeleton-card catalog-skeleton-card--peek" />
              <div class="catalog-skeleton-card catalog-skeleton-card--peek" />
            </div>
          </div>
        </div>

        <template v-else-if="products.length">
          <div class="catalog-grid catalog-grid--desktop">
            <CatalogProductCard
              v-for="(w, i) in products"
              :key="w.id"
              :watch="w"
              :instant="hasActiveFilters"
              :delay="(i % 6) * 0.05"
            />
          </div>

          <div class="catalog-mobile-rows">
            <div
              v-for="(row, rowIndex) in mobileProductRows"
              :key="`row-${rowIndex}`"
              class="catalog-mobile-row"
            >
              <div class="catalog-mobile-row__track">
                <div
                  v-for="(w, colIndex) in row"
                  :key="w.id"
                  class="catalog-mobile-row__item"
                >
                  <CatalogProductCard
                    :watch="w"
                    :instant="hasActiveFilters"
                    :delay="colIndex * 0.04"
                  />
                </div>
              </div>
            </div>
          </div>
        </template>

        <p v-else class="catalog-empty">{{ t('catalog.empty') }}</p>

        <nav
          v-if="mobileTotalPages > 1 && !isInitialLoad && products.length"
          class="catalog-mobile-pagination"
          :aria-label="catalogPageLabel"
        >
          <button
            type="button"
            class="catalog-mobile-pagination__btn"
            :disabled="mobilePage <= 1 || pending"
            @click="goMobilePage(mobilePage - 1)"
          >
            {{ t('catalog.pagePrev') }}
          </button>
          <span class="catalog-mobile-pagination__label">{{ catalogPageLabel }}</span>
          <button
            type="button"
            class="catalog-mobile-pagination__btn"
            :disabled="mobilePage >= mobileTotalPages || pending"
            @click="goMobilePage(mobilePage + 1)"
          >
            {{ t('catalog.pageNext') }}
          </button>
        </nav>

        <button v-if="hasMore && !isInitialLoad" type="button" class="catalog-load-more catalog-load-more--desktop" :disabled="pending" @click="loadMore">
          {{ t('catalog.loadMore') }}
        </button>
      </section>
  </div>
</template>

<style scoped>
.catalog-page {
  max-width: 100%;
  overflow-x: clip;
}

.catalog-empty {
  margin: 0;
  padding: 64px 16px;
  text-align: center;
  color: var(--white-dim);
  overflow-wrap: anywhere;
}

.catalog-price-pair {
  display: flex;
  flex: 0 0 auto;
  flex-wrap: nowrap;
  gap: 12px;
  min-width: max-content;
}

.catalog-price-input {
  width: 168px;
  min-width: 168px;
  height: 44px;
  text-transform: none;
  letter-spacing: 0.02em;
  white-space: nowrap;
}

.catalog-results--settled :deep(.products-card.reveal) {
  opacity: 1;
  transform: none;
  transition: none;
}

.catalog-price-input::placeholder {
  color: var(--white-dim);
  opacity: 0.55;
}

.catalog-filter-reset-wrap {
  flex: 1 1 100%;
  display: flex;
  justify-content: flex-end;
  margin-top: -4px;
  margin-bottom: 2px;
}

.catalog-filter-reset {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 0;
  border: none;
  background: transparent;
  color: rgba(200, 169, 110, 0.82);
  font-family: var(--font-body);
  font-size: 10px;
  font-weight: 500;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  cursor: pointer;
  transition: color 0.22s ease, opacity 0.22s ease;
}

.catalog-filter-reset svg {
  width: 13px;
  height: 13px;
  flex-shrink: 0;
  opacity: 0.9;
}

.catalog-filter-reset:hover {
  color: var(--gold-light);
}

.catalog-filter-reset--mobile {
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  justify-content: center;
  padding: 0;
  border-radius: 6px;
  border: 1px solid rgba(200, 169, 110, 0.22);
  background: rgba(255, 255, 255, 0.02);
}

.catalog-filter-reset--mobile svg {
  width: 15px;
  height: 15px;
}

.catalog-filter-reset--mobile span {
  display: none;
}

.catalog-filter-reset--drawer {
  padding: 6px 10px;
  margin-right: 4px;
  border-radius: 999px;
  border: 1px solid rgba(200, 169, 110, 0.22);
  background: rgba(255, 255, 255, 0.02);
}

.catalog-filter-drawer__head-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* —— Mobile toggle bar —— */
.catalog-mobile-bar {
  display: none;
  align-items: center;
  gap: 10px;
  padding: 0 16px 20px;
  background: var(--black);
}

.catalog-mobile-filter-btn {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 16px;
  height: 44px;
  border: 1px solid rgba(200, 169, 110, 0.3);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.03);
  color: var(--white-dim);
  font-family: var(--font-body);
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  cursor: pointer;
  transition: border-color 0.25s, background 0.25s;
}

.catalog-mobile-filter-btn svg {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

.catalog-mobile-filter-btn.has-active {
  border-color: rgba(200, 169, 110, 0.55);
  color: var(--gold);
}

.catalog-mobile-filter-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--gold);
  color: var(--black);
  font-size: 10px;
  font-weight: 700;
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

/* Hide desktop filters on mobile */
@media (max-width: 767px) {
  .catalog-filter-desktop {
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

  .catalog-search-input,
  .catalog-price-input {
    height: 44px;
    font-size: 16px;
  }
}

/* Hide mobile bar on desktop */
@media (min-width: 768px) {
  .catalog-mobile-bar {
    display: none;
  }
}

/* —— Filter drawer (mobile) —— */
.catalog-filter-drawer-overlay {
  position: fixed;
  inset: 0;
  z-index: 200;
  background: rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  display: flex;
  align-items: flex-end;
}

.catalog-filter-drawer {
  width: 100%;
  max-height: 90dvh;
  background: var(--black-2);
  border-top: 1px solid rgba(200, 169, 110, 0.2);
  border-radius: 16px 16px 0 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.catalog-filter-drawer__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 20px 16px;
  border-bottom: 1px solid rgba(200, 169, 110, 0.1);
}

.catalog-filter-drawer__title {
  font-family: var(--font-display);
  font-size: 1rem;
  font-weight: 400;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--white);
}

.catalog-filter-drawer__close {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1px solid rgba(200, 169, 110, 0.25);
  background: transparent;
  color: var(--white-dim);
  font-size: 1.4rem;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: border-color 0.2s, color 0.2s;
}

.catalog-filter-drawer__close:hover {
  border-color: rgba(200, 169, 110, 0.55);
  color: var(--gold);
}

.catalog-filter-drawer__body {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.catalog-drawer-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.catalog-drawer-label {
  font-family: var(--font-body);
  font-size: 9px;
  letter-spacing: 0.28em;
  text-transform: uppercase;
  color: var(--white-dim);
  opacity: 0.7;
}

.catalog-drawer-field .catalog-field {
  width: 100%;
}

.catalog-drawer-field .catalog-select {
  width: 100%;
  min-width: 0;
}

.catalog-drawer-price-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.catalog-filter-drawer__foot {
  display: flex;
  gap: 10px;
  padding: 16px 20px;
  border-top: 1px solid rgba(200, 169, 110, 0.1);
}

.catalog-drawer-apply {
  flex: 1;
  width: 100%;
  height: 48px;
  border-radius: 6px;
  border: none;
  background: linear-gradient(135deg, rgba(226, 201, 138, 0.95), rgba(154, 122, 69, 0.95));
  color: var(--black);
  font-family: var(--font-body);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  cursor: pointer;
  transition: filter 0.2s;
}

.catalog-drawer-apply:hover {
  filter: brightness(1.06);
}

/* —— Drawer transitions —— */
.drawer-enter-active,
.drawer-leave-active {
  transition: opacity 0.28s ease;
}

.drawer-enter-active .catalog-filter-drawer,
.drawer-leave-active .catalog-filter-drawer {
  transition: transform 0.32s cubic-bezier(0.16, 1, 0.3, 1);
}

.drawer-enter-from,
.drawer-leave-to {
  opacity: 0;
}

.drawer-enter-from .catalog-filter-drawer,
.drawer-leave-to .catalog-filter-drawer {
  transform: translateY(100%);
}

.catalog-skeleton-mobile {
  display: none;
}

.catalog-skeleton-grid--desktop {
  display: grid;
}

@media (max-width: 768px) {
  .catalog-skeleton-grid--desktop {
    display: none;
  }

  .catalog-skeleton-mobile {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 0 12px;
  }

  .catalog-skeleton-mobile-row {
    display: flex;
    gap: 10px;
  }

  .catalog-skeleton-card--peek {
    flex: 0 0 calc(50% - 5px);
    min-width: 0;
  }
}

/* —— Skeleton —— */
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

@media (max-width: 768px) {
  .catalog-skeleton-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 4px;
  }
}

@media (max-width: 480px) {
  .catalog-skeleton-grid {
    gap: 3px;
  }
}
</style>
