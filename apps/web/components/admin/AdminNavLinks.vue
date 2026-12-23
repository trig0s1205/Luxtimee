<script setup lang="ts">
const route = useRoute();
const auth = useAuthStore();
const mediaQueue = useMediaUploadStore();
const {
  unreadCount,
  soundEnabled,
  setSoundEnabled,
  desktopPermission,
  desktopButtonLabel,
  requestDesktopAlerts,
} = useAdminNotifications();

const unreadBadge = computed(() => {
  if (unreadCount.value <= 0) return '';
  return unreadCount.value > 99 ? '99+' : String(unreadCount.value);
});

const emit = defineEmits<{ navigate: [] }>();

const prePedidosOpen = ref(false);
const pedidosOpen = ref(false);
const sectionOpen = reactive({
  panel: true,
  pos: false,
  web: false,
  catalog: false,
  finance: false,
});

const SECTION_KEY = 'luxtime-admin-nav-sections';

function sectionForPath(path: string) {
  if (path.startsWith('/admin/dashboards')) return 'panel';
  if (path.startsWith('/admin/pos') || path.startsWith('/admin/comprobantes') || path.startsWith('/admin/pedidos/local')) return 'pos';
  if (
    path.startsWith('/admin/pre-pedidos')
    || path.startsWith('/admin/pedidos')
    || path.startsWith('/admin/envios')
    || path.startsWith('/admin/socios-mayoristas')
    || path.startsWith('/admin/mayorista-ofertas')
    || path.startsWith('/admin/garantias')
  ) return 'web';
  if (
    path.startsWith('/admin/inventario')
    || path.startsWith('/admin/catalog-settings')
    || path.startsWith('/admin/pending-info')
    || path.startsWith('/admin/importar-relojes')
  ) return 'catalog';
  return 'finance';
}

onMounted(() => {
  try {
    const saved = JSON.parse(localStorage.getItem(SECTION_KEY) || '{}') as Partial<typeof sectionOpen>;
    Object.assign(sectionOpen, saved);
  } catch {
    /* estado por defecto */
  }
  sectionOpen[sectionForPath(route.path)] = true;
});

watch(sectionOpen, (value) => {
  localStorage.setItem(SECTION_KEY, JSON.stringify(value));
}, { deep: true });

watch(() => route.path, (path) => {
  sectionOpen[sectionForPath(path)] = true;
});

type AdminNavLink = { to: string; label: string; superOnly?: boolean };

const localLinks: AdminNavLink[] = [
  { to: '/admin/pos', label: 'POS' },
  { to: '/admin/pos/mis-ventas', label: 'Mis ventas' },
  { to: '/admin/pos/caja', label: 'Cierre de caja' },
  { to: '/admin/comprobantes', label: 'Comprobantes' },
];

const dashboardLinks: AdminNavLink[] = [
  { to: '/admin/dashboards/ganancia', label: 'Ganancia', superOnly: true },
  { to: '/admin/dashboards/salud', label: 'Panel de salud' },
  { to: '/admin/dashboards/analytics', label: 'Tráfico web' },
];

const visibleDashboardLinks = computed(() =>
  dashboardLinks.filter((link) => !link.superOnly || auth.isSuperAdmin),
);

const linksBeforePedidos: AdminNavLink[] = [
  { to: '/admin/inventario', label: 'Inventario' },
  { to: '/admin/importar-relojes', label: 'Importar productos' },
  { to: '/admin/catalog-settings', label: 'Tipos, marcas y clases' },
  { to: '/admin/pending-info?section=cost', label: 'Precios y costos pendientes' },
];

const prePedidosLinks = [
  { to: '/admin/pre-pedidos/nuevo', label: 'Nuevo manual' },
  { to: '/admin/pre-pedidos/activos', label: 'Activos' },
  { to: '/admin/pre-pedidos/suspendidos', label: 'Suspendidos' },
];

const linksAfterPedidos: AdminNavLink[] = [
  { to: '/admin/socios-mayoristas', label: 'Mayoristas' },
  { to: '/admin/mayorista-ofertas', label: 'Extras' },
  { to: '/admin/garantias', label: 'Garantías' },
  { to: '/admin/envios', label: 'Envíos' },
];

const pedidosLinks = [
  { to: '/admin/pedidos/detal', label: 'Al detal' },
  { to: '/admin/pedidos/mayor', label: 'Al mayor' },
  { to: '/admin/pedidos/especiales', label: 'Ventas especiales' },
];

function isActive(path: string) {
  return route.path === path || route.path.startsWith(`${path}/`);
}

const isPedidosActive = computed(() => route.path.startsWith('/admin/pedidos'));
const isPrePedidosActive = computed(() => route.path.startsWith('/admin/pre-pedidos'));

watch(isPrePedidosActive, (active) => {
  if (active) prePedidosOpen.value = true;
}, { immediate: true });

watch(isPedidosActive, (active) => {
  if (active) pedidosOpen.value = true;
}, { immediate: true });

function visibleLinks(links: AdminNavLink[]) {
  return links.filter((item) => !item.superOnly || auth.isSuperAdmin);
}

function onNavigate() {
  emit('navigate');
}
</script>

<template>
  <nav class="admin-sidebar-nav">
    <div v-if="auth.isLocalSeller" class="admin-nav-section">
      <p class="admin-nav-section-label">Local</p>
      <NuxtLink
        v-for="link in localLinks"
        :key="link.to"
        :to="link.to"
        prefetch
        class="admin-nav-link"
        :class="{ active: isActive(link.to) }"
        @click="onNavigate"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="1" />
        </svg>
        {{ link.label }}
      </NuxtLink>
    </div>

    <template v-else>
      <div class="admin-nav-section" :class="{ 'is-open': sectionOpen.panel }">
        <button
          type="button"
          class="admin-nav-section-label"
          :aria-expanded="sectionOpen.panel"
          @click="sectionOpen.panel = !sectionOpen.panel"
        >
          Panel
          <svg class="admin-nav-section-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
        <div v-show="sectionOpen.panel">
        <NuxtLink
          v-for="link in visibleDashboardLinks"
          :key="link.to"
          :to="link.to"
          prefetch
          class="admin-nav-link"
          :class="{ active: isActive(link.to) }"
          @click="onNavigate"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <path d="M3 12h4l2-7 4 14 2-7h6" />
          </svg>
          {{ link.label }}
        </NuxtLink>
        </div>
      </div>

      <div class="admin-nav-section" :class="{ 'is-open': sectionOpen.pos }">
        <button
          type="button"
          class="admin-nav-section-label"
          :aria-expanded="sectionOpen.pos"
          @click="sectionOpen.pos = !sectionOpen.pos"
        >
          Tienda física (POS)
          <svg class="admin-nav-section-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
        <div v-show="sectionOpen.pos">
        <NuxtLink
          v-for="link in localLinks"
          :key="`staff-${link.to}`"
          :to="link.to"
          prefetch
          class="admin-nav-link"
          :class="{ active: isActive(link.to) }"
          @click="onNavigate"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="1" />
          </svg>
          {{ link.label }}
        </NuxtLink>
        <NuxtLink to="/admin/pedidos/local" prefetch class="admin-nav-link" :class="{ active: isActive('/admin/pedidos/local') }" @click="onNavigate">Pedidos en el local</NuxtLink>
        </div>
      </div>

      <div class="admin-nav-section" :class="{ 'is-open': sectionOpen.web }">
        <button
          type="button"
          class="admin-nav-section-label"
          :aria-expanded="sectionOpen.web"
          @click="sectionOpen.web = !sectionOpen.web"
        >
          Tienda Web
          <svg class="admin-nav-section-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
        <div v-show="sectionOpen.web">
        <div class="admin-nav-dropdown" :class="{ 'is-open': prePedidosOpen }">
          <button
            type="button"
            class="admin-nav-link admin-nav-link--toggle"
            :class="{ active: isPrePedidosActive }"
            :aria-expanded="prePedidosOpen"
            @click="prePedidosOpen = !prePedidosOpen"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="1" />
            </svg>
            Pre-pedidos
            <svg class="admin-nav-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>

          <div v-show="prePedidosOpen" class="admin-nav-dropdown-menu">
            <NuxtLink
              v-for="link in prePedidosLinks"
              :key="link.to"
              :to="link.to"
              prefetch
              class="admin-nav-link admin-nav-link--sub"
              :class="{ active: isActive(link.to) }"
              @click="onNavigate"
            >
              {{ link.label }}
            </NuxtLink>
          </div>
        </div>

        <div class="admin-nav-dropdown" :class="{ 'is-open': pedidosOpen }">
          <button
            type="button"
            class="admin-nav-link admin-nav-link--toggle"
            :class="{ active: isPedidosActive }"
            :aria-expanded="pedidosOpen"
            @click="pedidosOpen = !pedidosOpen"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="1" />
            </svg>
            Pedidos
            <svg class="admin-nav-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>

          <div v-show="pedidosOpen" class="admin-nav-dropdown-menu">
            <NuxtLink
              v-for="link in pedidosLinks"
              :key="link.to"
              :to="link.to"
              prefetch
              class="admin-nav-link admin-nav-link--sub"
              :class="{ active: isActive(link.to) }"
              @click="onNavigate"
            >
              {{ link.label }}
            </NuxtLink>
          </div>
        </div>
        <NuxtLink
          v-for="link in visibleLinks(linksAfterPedidos)"
          :key="`${link.to}-${link.label}`"
          :to="link.to"
          prefetch
          class="admin-nav-link"
          :class="{ active: isActive(link.to) }"
          @click="onNavigate"
        >
          {{ link.label }}
        </NuxtLink>
        </div>
      </div>

      <div class="admin-nav-section" :class="{ 'is-open': sectionOpen.catalog }">
        <button
          type="button"
          class="admin-nav-section-label"
          :aria-expanded="sectionOpen.catalog"
          @click="sectionOpen.catalog = !sectionOpen.catalog"
        >
          Catálogo e Inventario
          <svg class="admin-nav-section-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
        <div v-show="sectionOpen.catalog">
        <NuxtLink
          v-for="link in visibleLinks(linksBeforePedidos)"
          :key="`${link.to}-${link.label}`"
          :to="link.to"
          prefetch
          class="admin-nav-link"
          :class="{ active: isActive(link.to) }"
          @click="onNavigate"
        >
          {{ link.label }}
        </NuxtLink>
        </div>
      </div>

      <div class="admin-nav-section" :class="{ 'is-open': sectionOpen.finance }">
        <button
          type="button"
          class="admin-nav-section-label"
          :aria-expanded="sectionOpen.finance"
          @click="sectionOpen.finance = !sectionOpen.finance"
        >
          Finanzas y Operación
          <svg class="admin-nav-section-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
        <div v-show="sectionOpen.finance">
        <NuxtLink
          to="/admin/gastos"
          prefetch
          class="admin-nav-link"
          :class="{ active: isActive('/admin/gastos') }"
          @click="onNavigate"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <path d="M6 3h12v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21V3z" />
            <path d="M9 8h6M9 12h6M9 16h4" />
          </svg>
          Gastos (Local / Web)
        </NuxtLink>

        <NuxtLink
          to="/admin/ventas"
          prefetch
          class="admin-nav-link"
          :class="{ active: route.path === '/admin/ventas' }"
          @click="onNavigate"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <path d="M4 4h16v2H4zM4 8h16l-2 10H6L4 8z" />
            <path d="M9 12h6M9 15h4" />
          </svg>
          Ventas
        </NuxtLink>
        <NuxtLink
          v-if="auth.isSuperAdmin"
          to="/admin/ventas/todas"
          prefetch
          class="admin-nav-link"
          :class="{ active: isActive('/admin/ventas/todas') }"
          @click="onNavigate"
        >
          Todas las ventas
        </NuxtLink>

        <NuxtLink
          to="/admin/notificaciones"
          prefetch
          class="admin-nav-link"
          :class="{ active: isActive('/admin/notificaciones') }"
          @click="onNavigate"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 7h18s-3 0-3-7" />
            <path d="M13.7 21a2 2 0 0 1-3.4 0" />
          </svg>
          Notificaciones
          <span
            v-if="unreadBadge"
            class="admin-nav-badge"
            :aria-label="`${unreadCount} sin leer`"
          >{{ unreadBadge }}</span>
        </NuxtLink>
        <button
          type="button"
          class="admin-nav-sound"
          @click="setSoundEnabled(!soundEnabled)"
        >
          {{ soundEnabled ? 'Silenciar avisos' : 'Activar sonido' }}
        </button>
        <button
          v-if="desktopPermission !== 'unsupported'"
          type="button"
          class="admin-nav-sound"
          :disabled="desktopPermission === 'denied'"
          @click="requestDesktopAlerts()"
        >
          {{ desktopButtonLabel }}
        </button>

        <NuxtLink
          to="/admin/multimedia"
          prefetch
          class="admin-nav-link"
          :class="{ active: isActive('/admin/multimedia') }"
          @click="onNavigate"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
            <circle cx="12" cy="13" r="3" />
          </svg>
          Multimedia
          <span
            v-if="mediaQueue.pendingCount > 0"
            class="admin-nav-badge"
            :aria-label="`${mediaQueue.pendingCount} procesos activos`"
          >{{ mediaQueue.pendingCount }}</span>
        </NuxtLink>
        </div>
      </div>
    </template>
  </nav>
</template>
