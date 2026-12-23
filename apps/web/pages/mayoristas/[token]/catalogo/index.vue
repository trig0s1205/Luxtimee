<script setup lang="ts">
import type { WatchPublicDto, WholesaleBestSellerDto } from '@luxtime/shared';
import { CATALOG_PAGE_SIZE, catalogRange, catalogTotalPages, parseCatalogPage } from '~/utils/catalog-pagination';

definePageMeta({ middleware: ['wholesale'] });

type CollectionPill = {
  key: string;
  label: string;
  kind: 'all' | 'brand' | 'category';
  slug?: string;
};

const { t } = useLocale();
const route = useRoute();
const router = useRouter();
const catalog = useCatalogData();
const cart = useWholesaleCartStore();
const { session, logout, fetchSession } = useWholesaleSession();
const { goBack } = useStorefrontBack();

async function onLogout() {
  await logout();
  await navigateTo('/mayoristas');
}

const searchInput = ref('');
const searchQuery = ref('');
const page = ref(parseCatalogPage(route.query.page));
const sort = ref<'newest' | 'best_sellers'>('newest');
const collection = ref('all');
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

const { data: facetData } = await useAsyncData(
  'wholesale-catalog-facets',
  () => catalog.listWholesaleCatalog({
    page: 1,
    limit: 200,
    available: 'true',
    sort: 'newest',
  }),
  { server: false },
);

const catalogTotal = computed(() => facetData.value?.total ?? 0);

const pills = computed<CollectionPill[]>(() => {
  const items = facetData.value?.data ?? [];
  const brands = new Map<string, string>();
  const categories = new Map<string, string>();
  for (const watch of items) {
    if (watch.brand?.slug) brands.set(watch.brand.slug, watch.brand.name);
    if (watch.category?.slug) categories.set(watch.category.slug, watch.category.name);
  }
  const next: CollectionPill[] = [{ key: 'all', label: `TODOS (${catalogTotal.value})`, kind: 'all' }];
  for (const [slug, name] of brands) {
    next.push({ key: `brand:${slug}`, label: name, kind: 'brand', slug });
  }
  for (const [slug, name] of categories) {
    if ([...brands.values()].some((brand) => brand.toLowerCase() === name.toLowerCase())) continue;
    next.push({ key: `category:${slug}`, label: name, kind: 'category', slug });
  }
  return next;
});

const selectedPill = computed(() => pills.value.find((pill) => pill.key === collection.value) ?? pills.value[0]);

const wholesaleKey = computed(() =>
  `wholesale-catalog-${searchQuery.value}-${page.value}-${sort.value}-${collection.value}`,
);

const { data, pending, refresh, error } = await useAsyncData(
  wholesaleKey,
  () => catalog.listWholesaleCatalog({
    page: page.value,
    limit: CATALOG_PAGE_SIZE,
    sort: sort.value,
    available: 'true',
    search: searchQuery.value.trim() || undefined,
    brand: selectedPill.value?.kind === 'brand' ? selectedPill.value.slug : undefined,
    category: selectedPill.value?.kind === 'category' ? selectedPill.value.slug : undefined,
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

const watches = computed(() => data.value?.data ?? []);
const total = computed(() => data.value?.total ?? 0);
const availableCount = computed(() => catalogTotal.value || total.value);
const totalPages = computed(() => catalogTotalPages(total.value));
const range = computed(() => catalogRange(page.value, total.value));
const rangeLabel = computed(() => `Mostrando ${range.value.start}–${range.value.end} de ${range.value.total} relojes`);
const filtersActive = computed(() => !!searchQuery.value.trim() || collection.value !== 'all');

function asBestSeller(watch: WatchPublicDto, rank: number): WholesaleBestSellerDto {
  return {
    ...watch,
    rank,
    popularity: rank === 1 ? 'top1' : rank <= 10 ? 'top10' : 'popular',
  };
}

const bestSellers = computed<WholesaleBestSellerDto[]>(() => {
  const ranked = (bestData.value ?? []).filter((item) => item.stock > 0);
  if (ranked.length) return ranked.slice(0, 3);
  return (facetData.value?.data ?? [])
    .filter((item) => item.stock > 0)
    .slice(0, 3)
    .map((item, index) => asBestSeller(item, index + 1));
});

const showBestSellers = computed(() => !filtersActive.value && bestSellers.value.length > 0);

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

function selectCollection(key: string) {
  if (collection.value === key) return;
  collection.value = key;
  resetPage();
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
  <div class="ws-page">
    <header class="ws-hero">
      <button type="button" class="ws-hero__back" @click="goBack">
        &lt; VOLVER
      </button>
      <div class="ws-hero__center">
        <p class="ws-hero__eyebrow">Acceso privado</p>
        <h1>Catálogo mayorista</h1>
        <p class="ws-hero__meta">
          Mín. 4 unidades · Precios mayorista
          <template v-if="availableCount"> · {{ availableCount }} relojes disponibles</template>
        </p>
        <p v-if="session" class="ws-hero__session">
          {{ session.name }}<template v-if="session.email"> · {{ session.email }}</template>
        </p>
      </div>
      <p class="ws-hero__status">• Mayoristas Luxtimee</p>
    </header>

    <div class="ws-toolbar">
      <div class="ws-toolbar__left">
        <label class="ws-sort">
          <span class="sr-only">{{ t('wholesaleCatalog.sortLabel') }}</span>
          <select v-model="sort" @change="resetPage">
            <option value="newest">{{ t('wholesaleCatalog.sortNewest') }}</option>
            <option value="best_sellers">{{ t('wholesaleCatalog.sortBest') }}</option>
          </select>
        </label>
        <div class="ws-pills" role="tablist" aria-label="Colecciones">
          <button
            v-for="pill in pills"
            :key="pill.key"
            type="button"
            class="ws-pill"
            :class="{ 'ws-pill--active': collection === pill.key }"
            @click="selectCollection(pill.key)"
          >
            {{ pill.label }}
          </button>
        </div>
      </div>
      <div class="ws-toolbar__right">
        <div class="ws-search">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3-3" />
          </svg>
          <input
            v-model="searchInput"
            type="search"
            enterkeyhint="search"
            autocomplete="off"
            placeholder="Buscar marca, modelo o SKU"
            @input="onSearchInput"
          >
          <button
            v-if="searchInput"
            type="button"
            class="ws-search__clear"
            aria-label="Limpiar búsqueda"
            @click="clearSearch"
          >
            ×
          </button>
        </div>
        <button type="button" class="ws-logout" @click="onLogout">
          Cerrar acceso
        </button>
      </div>
    </div>

    <div v-if="bestPending && !filtersActive" class="best-skeleton" aria-hidden="true">
      <span /><span /><span />
    </div>
    <WholesaleBestSellers v-else-if="showBestSellers" :items="bestSellers" />

    <section id="wholesale-grid" class="ws-collection">
      <header class="ws-collection__head">
        <h2>Colección completa</h2>
        <p v-if="!pending && total > 0">{{ rangeLabel }}</p>
      </header>

      <div v-if="pending" class="ws-grid" aria-hidden="true">
        <div v-for="i in 10" :key="i" class="ws-skeleton" />
      </div>

      <p v-else-if="error" class="ws-status">No se pudo cargar el catálogo. Intenta de nuevo.</p>

      <div v-else-if="watches.length" class="ws-grid">
        <CatalogWholesaleWatchCard
          v-for="watch in watches"
          :key="watch.id"
          :watch="watch"
          compact
        />
      </div>

      <p v-else class="ws-status">No hay relojes disponibles.</p>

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
.ws-page {
  max-width: 1320px;
  margin: 0 auto;
  padding: 12px 20px 56px;
  overflow-x: clip;
  background: #faf8f4;
}

.ws-hero {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: start;
  gap: 16px;
  padding: 8px 0 22px;
}

.ws-hero__back {
  justify-self: start;
  border: none;
  background: transparent;
  color: rgba(31, 29, 26, 0.55);
  font-family: var(--font-body);
  font-size: 11px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  cursor: pointer;
}

.ws-hero__center {
  text-align: center;
}

.ws-hero__eyebrow,
.ws-hero__status,
.ws-hero__meta {
  font-family: var(--font-body);
  font-size: 11px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.ws-hero__eyebrow {
  color: #8b6b3e;
}

.ws-hero h1 {
  margin-top: 6px;
  font-family: var(--font-display);
  font-size: clamp(34px, 4.4vw, 52px);
  font-weight: 400;
  line-height: 1.05;
  color: #1f1d1a;
}

.ws-hero__meta {
  margin-top: 10px;
  color: rgba(31, 29, 26, 0.55);
}

.ws-hero__session {
  margin-top: 6px;
  font-size: 12px;
  color: rgba(31, 29, 26, 0.45);
}

.ws-hero__status {
  justify-self: end;
  color: #8b6b3e;
}

.ws-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 0;
  border-top: 1px solid #e5dfd5;
  border-bottom: 1px solid #e5dfd5;
}

.ws-toolbar__left,
.ws-toolbar__right {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.ws-toolbar__left {
  flex: 1;
}

.ws-sort select,
.ws-pill,
.ws-logout,
.ws-search input {
  height: 38px;
  border: 1px solid #e5dfd5;
  background: #faf8f4;
  color: #1f1d1a;
  font-family: var(--font-body);
}

.ws-sort select {
  appearance: none;
  padding: 0 28px 0 14px;
  border-radius: 999px;
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  background-image: linear-gradient(45deg, transparent 50%, #1f1d1a 50%), linear-gradient(135deg, #1f1d1a 50%, transparent 50%);
  background-position: calc(100% - 16px) 16px, calc(100% - 11px) 16px;
  background-size: 5px 5px, 5px 5px;
  background-repeat: no-repeat;
}

.ws-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  min-width: 0;
}

.ws-pill {
  padding: 0 12px;
  border-radius: 999px;
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  cursor: pointer;
}

.ws-pill--active {
  background: #8b6b3e;
  border-color: #8b6b3e;
  color: #faf8f4;
}

.ws-search {
  position: relative;
  display: flex;
  align-items: center;
  min-width: 280px;
}

.ws-search svg {
  position: absolute;
  left: 12px;
  width: 15px;
  height: 15px;
  color: rgba(31, 29, 26, 0.45);
}

.ws-search input {
  width: 100%;
  padding: 0 32px 0 34px;
  border-radius: 999px;
  font-size: 13px;
  outline: none;
}

.ws-search__clear {
  position: absolute;
  right: 10px;
  border: none;
  background: transparent;
  color: rgba(31, 29, 26, 0.45);
  font-size: 18px;
  cursor: pointer;
}

.ws-logout {
  flex-shrink: 0;
  padding: 0 14px;
  border-radius: 999px;
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  cursor: pointer;
}

.ws-collection {
  padding: 28px 0 0;
}

.ws-collection__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.ws-collection__head h2 {
  font-family: var(--font-display);
  font-size: clamp(28px, 3vw, 36px);
  font-weight: 400;
  color: #1f1d1a;
}

.ws-collection__head p,
.ws-status {
  font-size: 12px;
  letter-spacing: 0.04em;
  color: rgba(31, 29, 26, 0.5);
}

.ws-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.ws-skeleton,
.best-skeleton span {
  display: block;
  background: linear-gradient(90deg, #f3efe8 25%, #ebe4d8 50%, #f3efe8 75%);
  background-size: 200% 100%;
  animation: ws-shimmer 1.2s infinite;
}

.ws-skeleton {
  aspect-ratio: 3 / 4;
  border: 1px solid #e5dfd5;
}

.best-skeleton {
  display: grid;
  grid-template-columns: 7fr 5fr;
  gap: 16px;
  padding-top: 28px;
}

.best-skeleton span {
  min-height: 180px;
  border: 1px solid #e5dfd5;
}

.best-skeleton span:first-child {
  min-height: 340px;
}

@keyframes ws-shimmer {
  from { background-position: 100% 0; }
  to { background-position: -100% 0; }
}

.ws-status {
  padding: 28px 0;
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
  .ws-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (min-width: 1024px) {
  .ws-page {
    padding: 16px 32px 64px;
  }

  .ws-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 18px;
  }
}

@media (min-width: 1280px) {
  .ws-grid {
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 20px;
  }
}

@media (max-width: 900px) {
  .ws-hero {
    grid-template-columns: 1fr;
    justify-items: center;
    text-align: center;
  }

  .ws-hero__back,
  .ws-hero__status {
    justify-self: center;
  }

  .ws-toolbar {
    flex-direction: column;
    align-items: stretch;
  }

  .ws-toolbar__left,
  .ws-toolbar__right {
    flex-wrap: wrap;
    width: 100%;
  }

  .ws-search {
    flex: 1 1 100%;
    min-width: 0;
  }

  .ws-collection__head {
    flex-direction: column;
    align-items: flex-start;
  }

  .best-skeleton {
    grid-template-columns: 1fr;
  }
}
</style>
