<script setup lang="ts">
import type { ProfitDashboardDto } from '@luxtime/shared';
import type { ChartGranularity, ChartOrderInput } from '~/utils/chart-series';
import { formatCop } from '~/utils/format';
import { ADMIN_CACHE_MS } from '~/utils/admin-cache';

const AdminRevenueTrendChartLazy = defineAsyncComponent(() => import('~/components/admin/RevenueTrendChart.vue'));

definePageMeta({ middleware: ['admin'], keepalive: true });

const auth = useAuthStore();
const api = useApi();

if (!auth.isSuperAdmin) {
  throw createError({ statusCode: 403, message: 'Solo Super Admin' });
}

type ChartPeriod = 'day' | 'week' | 'month' | 'all';
const chartPeriod = ref<ChartPeriod>('month');

const chartPeriods: { key: ChartPeriod; label: string }[] = [
  { key: 'day', label: 'Hoy' },
  { key: 'week', label: '1 semana' },
  { key: 'month', label: '1 mes' },
  { key: 'all', label: 'Histórico' },
];

const granularity = computed<ChartGranularity>(() => {
  if (chartPeriod.value === 'day') return 'hour';
  if (chartPeriod.value === 'all') return 'month';
  return 'day';
});

type ProfitMetric = 'profit' | 'commission';
const chartMetric = ref<ProfitMetric>('profit');

const metricOptions: { key: ProfitMetric; label: string }[] = [
  { key: 'profit', label: 'Ganancia neta' },
  { key: 'commission', label: 'Comisión secretaría' },
];

const chartTitle = computed(() =>
  chartMetric.value === 'commission' ? 'COMISIÓN SECRETARÍA' : 'GANANCIA NETA',
);

const profitCacheKey = computed(() => `profit-dashboard-${chartPeriod.value}`);

const { data: dashboard, refresh, pending } = useAdminCachedData(
  profitCacheKey,
  () => api.get<ProfitDashboardDto>(`/dashboards/profit?period=${chartPeriod.value}`),
  { staleTime: ADMIN_CACHE_MS.dashboards, watch: [chartPeriod] },
);

const kpis = computed(() => {
  const data = dashboard.value;
  if (!data) return [];

  return [
    {
      key: 'revenue',
      label: 'Ingresos por relojes',
      value: formatCop(data.totalRevenue),
      subtitle: 'Abonos y saldos de relojes · sin domicilios',
      highlight: 'gold' as const,
      badge: null,
    },
    {
      key: 'shipping',
      label: 'Ingresos por domicilios',
      value: formatCop(data.totalShippingRevenue),
      subtitle: 'Separado de ganancias · fondo para vehículo de entregas',
      highlight: 'white' as const,
      badge: data.shippingItems.length ? `${data.shippingItems.length} envíos` : null,
    },
    {
      key: 'profit',
      label: 'Ganancia neta',
      value: formatCop(data.totalProfit),
      subtitle: `Ingresos − costos − empaque − comisión (${data.totalCommission ? formatCop(data.totalCommission) : '$0'})`,
      highlight: 'white' as const,
      badge: null,
    },
    {
      key: 'commission',
      label: 'Comisión secretaría',
      value: formatCop(data.totalCommission),
      subtitle: `${data.commissionPercent}% solo en ventas web · local sin comisión`,
      highlight: 'white' as const,
      badge: null,
    },
    {
      key: 'reinvestment',
      label: 'Fondo de reinversión',
      value: formatCop(data.totalReinvestmentFund),
      subtitle: `${data.reinvestmentPercent}% de la ganancia neta · ahorro para relojería`,
      highlight: 'white' as const,
      badge: null,
    },
    {
      key: 'owner',
      label: 'Ganancia libre del dueño',
      value: formatCop(data.totalOwnerProfit),
      subtitle: `${data.ownerProfitPercent}% de la ganancia neta · margen libre`,
      highlight: 'gold' as const,
      badge: null,
    },
    {
      key: 'packaging',
      label: 'Empaque y kit (caja, paño, pila)',
      value: formatCop(data.totalPackagingCost),
      subtitle: 'Ya está restado de la ganancia bruta y neta',
      highlight: 'white' as const,
      badge: null,
    },
    {
      key: 'inventory',
      label: 'Inversión en inventario',
      value: formatCop(data.totalInventoryInvestment),
      subtitle: 'Costo total del stock actual en catálogo',
      highlight: 'white' as const,
      badge: null,
    },
  ];
});

const orderTypeLabels: Record<string, string> = {
  DETAL: 'Al detal',
  MAYORISTA: 'Mayorista',
  ESPECIAL: 'Venta especial',
};

const orderStatusLabels: Record<string, string> = {
  PENDIENTE: 'Pendiente',
  PAGADO: 'Pagado',
  ENVIADO: 'Enviado',
  ENTREGADO: 'Entregado',
};

const channelLabels: Record<string, string> = {
  WEB: 'Web',
  LOCAL: 'Local',
};

const channelRows = computed(() => {
  const byChannel = dashboard.value?.byChannel;
  if (!byChannel) return [];
  return [
    { key: 'web', label: 'Web', totals: byChannel.web },
    { key: 'local', label: 'Local', totals: byChannel.local },
    { key: 'total', label: 'Total', totals: byChannel.total },
  ].map((row) => ({
    ...row,
    revenue: formatCop(row.totals.revenue),
    cost: formatCop(row.totals.cost),
    grossProfit: formatCop(row.totals.grossProfit),
    packaging: formatCop(row.totals.packagingCost),
    commission: formatCop(row.totals.commission),
    profit: formatCop(row.totals.profit),
    shipping: formatCop(row.totals.shippingRevenue),
  }));
});

const activityRows = computed(() =>
  (dashboard.value?.items ?? []).map((item) => ({
    id: `${item.orderId}-${item.productName}`,
    orderId: item.readableId,
    date: new Date(item.paidAt).toLocaleDateString('es-CO'),
    channel: channelLabels[item.channel] ?? item.channel,
    type: orderTypeLabels[item.orderType] ?? item.orderType,
    watch: item.productName,
    status: orderStatusLabels[item.orderStatus] ?? item.orderStatus,
    cost: formatCop(item.cost),
    profit: formatCop(item.profit),
    commission: formatCop(item.commission),
    commissionPercent: `${item.commissionPercent}%`,
  })),
);

const ordersByMetric = computed<ChartOrderInput[]>(() => {
  const items = dashboard.value?.items ?? [];
  const grouped = new Map<string, { paidAt: string; readableId: string; total: number; products: string[] }>();

  for (const item of items) {
    const value = Number(chartMetric.value === 'commission' ? item.commission : item.profit);
    if (!Number.isFinite(value)) continue;

    const entry = grouped.get(item.orderId) ?? {
      paidAt: item.paidAt,
      readableId: item.readableId,
      total: 0,
      products: [],
    };
    entry.total += value;
    entry.products.push(item.productName);
    grouped.set(item.orderId, entry);
  }

  return [...grouped.entries()].map(([orderId, entry]) => ({
    id: orderId,
    at: entry.paidAt,
    amount: entry.total,
    sku: entry.readableId,
  }));
});

// Debe coincidir con periodStart() del backend para que el eje X no se corte.
const rangeStart = computed<number | null>(() => {
  const now = new Date();
  if (chartPeriod.value === 'day') {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  }
  if (chartPeriod.value === 'week') return now.getTime() - 7 * 86400000;
  if (chartPeriod.value === 'month') return new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  return null;
});

type ExportPeriod = 'day' | 'week' | 'month';
const exportPeriod = ref<ExportPeriod>('day');
const exportPeriods: { key: ExportPeriod; label: string }[] = [
  { key: 'day', label: 'Diario' },
  { key: 'week', label: 'Semanal' },
  { key: 'month', label: 'Mensual' },
];
const exporting = ref<'pdf' | 'excel' | null>(null);

async function exportReport(type: 'pdf' | 'excel') {
  exporting.value = type;
  try {
    const config = useRuntimeConfig();
    const endpoint = type === 'pdf' ? 'profit/export/pdf' : 'profit/export/excel';
    window.open(`${config.public.apiBaseUrl}/dashboards/${endpoint}?period=${exportPeriod.value}`, '_blank');
  } finally {
    window.setTimeout(() => {
      exporting.value = null;
    }, 800);
  }
}

useSeoMeta({ title: 'Dashboard de Ganancia — LUXTIMEE Admin' });
</script>

<template>
  <div class="health-dashboard">
    <header class="health-dashboard-header">
      <div>
        <h1 class="health-dashboard-title">Dashboard de Ganancia (Super Admin)</h1>
        <p class="health-dashboard-subtitle">Desglose financiero y comisiones de secretaría</p>
      </div>
    </header>

    <section class="health-table-card health-export-card">
      <div class="health-table-header">
        <h3>Exportar reporte</h3>
      </div>
      <p class="health-export-hint">
        Los reportes en PDF y Excel incluyen los datos de contacto del Super Admin registrados en Configuración.
        El histórico no se puede exportar por su volumen de datos: elige diario, semanal o mensual.
      </p>
      <div class="health-export-controls">
        <div class="health-chart-toggle">
          <button
            v-for="period in exportPeriods"
            :key="period.key"
            type="button"
            :class="{ active: exportPeriod === period.key }"
            @click="exportPeriod = period.key"
          >
            {{ period.label }}
          </button>
        </div>
        <div class="health-header-actions">
          <button type="button" class="health-export-btn" :disabled="exporting === 'pdf'" @click="exportReport('pdf')">
            {{ exporting === 'pdf' ? 'Generando...' : 'Exportar PDF' }}
          </button>
          <button type="button" class="health-export-btn" :disabled="exporting === 'excel'" @click="exportReport('excel')">
            {{ exporting === 'excel' ? 'Generando...' : 'Exportar Excel' }}
          </button>
        </div>
      </div>
    </section>

    <div v-if="pending" class="health-kpi-grid health-kpi-grid--six">
      <article v-for="i in 7" :key="i" class="health-kpi-card">Cargando...</article>
    </div>

    <div v-else class="health-kpi-grid health-kpi-grid--six">
      <article v-for="kpi in kpis" :key="kpi.key" class="health-kpi-card">
        <p class="health-kpi-label">{{ kpi.label }}</p>
        <p class="health-kpi-value" :class="{ gold: kpi.highlight === 'gold' }">{{ kpi.value }}</p>
        <span v-if="kpi.badge" class="health-kpi-badge">{{ kpi.badge }}</span>
        <p v-if="kpi.subtitle" class="health-kpi-subtitle">{{ kpi.subtitle }}</p>
      </article>
    </div>

    <AdminExpensesSummary :period="chartPeriod" />

    <section class="health-table-card">
      <div class="health-table-header">
        <h3>Ganancia por canal</h3>
      </div>
      <table class="health-table">
        <thead>
          <tr>
            <th>Canal</th>
            <th>Ingreso</th>
            <th>Costo</th>
            <th>Empaque y kit</th>
            <th>Ganancia bruta</th>
            <th>Comisión</th>
            <th>Ganancia neta</th>
            <th>Domicilios</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="pending && !channelRows.length">
            <td colspan="8">Cargando...</td>
          </tr>
          <tr v-else-if="!channelRows.length">
            <td colspan="8">Sin datos por canal.</td>
          </tr>
          <tr v-for="row in channelRows" :key="row.key">
            <td>{{ row.label }}</td>
            <td>{{ row.revenue }}</td>
            <td>{{ row.cost }}</td>
            <td>{{ row.packaging }}</td>
            <td>{{ row.grossProfit }}</td>
            <td>{{ row.commission }}</td>
            <td class="profit-cell">{{ row.profit }}</td>
            <td>{{ row.shipping }}</td>
          </tr>
        </tbody>
      </table>
    </section>

    <div class="health-main-grid health-main-grid--single">
      <AdminRevenueTrendChartLazy
        :title="chartTitle"
        :ranges="chartPeriods"
        :range="chartPeriod"
        :granularity="granularity"
        :orders="ordersByMetric"
        :from="rangeStart"
        :loading="pending"
        color="#D4AF37"
        :metric-options="metricOptions"
        :metric="chartMetric"
        empty-title="Sin ganancias en este periodo"
        empty-subtitle="Los pedidos al detal y mayorista aparecerán aquí"
        @update:range="chartPeriod = $event as ChartPeriod"
        @update:metric="chartMetric = $event as ProfitMetric"
        @retry="refresh()"
      />
    </div>

    <section class="health-table-card">
      <div class="health-table-header">
        <h3>Ventas con desglose financiero</h3>
      </div>

      <table class="health-table">
        <thead>
          <tr>
            <th>Pedido</th>
            <th>Fecha</th>
            <th>Canal</th>
            <th>Tipo</th>
            <th>Reloj</th>
            <th>Estado</th>
            <th>Costo</th>
            <th>Ganancia</th>
            <th>Comisión (%)</th>
            <th>Comisión</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="!activityRows.length">
            <td colspan="10">Sin ventas en el periodo seleccionado.</td>
          </tr>
          <tr v-for="row in activityRows" :key="row.id">
            <td>{{ row.orderId }}</td>
            <td>{{ row.date }}</td>
            <td>{{ row.channel }}</td>
            <td>{{ row.type }}</td>
            <td>{{ row.watch }}</td>
            <td>{{ row.status }}</td>
            <td>{{ row.cost }}</td>
            <td class="profit-cell">{{ row.profit }}</td>
            <td>{{ row.commissionPercent }}</td>
            <td>{{ row.commission }}</td>
          </tr>
        </tbody>
      </table>
    </section>
  </div>
</template>



