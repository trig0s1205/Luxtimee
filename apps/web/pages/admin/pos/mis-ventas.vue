<script setup lang="ts">
import type { PosMySaleDto } from '@luxtime/shared';
import { extractApiErrorMessage } from '~/utils/api-error';
import { formatCop } from '~/utils/format';

definePageMeta({ middleware: ['admin'] });
useSeoMeta({ title: 'Mis ventas — LUXTIMEE Admin' });

type SalesSummary = {
  soldTotal: number;
  saleCount: number;
  unitCount: number;
  averageTicket: number;
  topMethod: { method: string; amount: number; percent: number } | null;
};

function bogotaToday() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

const METHOD_LABEL: Record<string, string> = {
  EFECTIVO: 'Efectivo',
  TRANSFERENCIA: 'Transferencia',
  DATAFONO_BOLD: 'Datáfono',
  NO_ESPECIFICADO: 'Sin método',
};

const api = useApi();
const auth = useAuthStore();
const toast = useToast();
const config = useRuntimeConfig();

const date = ref(bogotaToday());
const sellerId = ref('');
const method = ref('');
const search = ref('');
const page = ref(1);
const limit = 25;
const pending = ref(false);
const items = ref<PosMySaleDto[]>([]);
const total = ref(0);
const voidedCount = ref(0);
const summary = ref<SalesSummary>({
  soldTotal: 0,
  saleCount: 0,
  unitCount: 0,
  averageTicket: 0,
  topMethod: null,
});

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / limit)));
const isAdmin = computed(() => auth.isStaff || auth.isSuperAdmin);
const voidTarget = ref<PosMySaleDto | null>(null);
const voidReason = ref('');
const voidPending = ref(false);
const hideTarget = ref<PosMySaleDto | null>(null);
const hidePending = ref(false);
const bulkHideOpen = ref(false);
const detailSale = ref<PosMySaleDto | null>(null);
useBodyScrollLock(() => Boolean(voidTarget.value || hideTarget.value || bulkHideOpen.value || detailSale.value));
const bulkHidePending = ref(false);

let searchTimer: ReturnType<typeof setTimeout> | null = null;

function sameBogotaDay(iso: string) {
  const saleDay = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso));
  return saleDay === bogotaToday();
}

function canVoid(sale: PosMySaleDto) {
  if (isVoided(sale)) return false;
  if (isAdmin.value) return true;
  return sale.sellerId === auth.user?.id && sameBogotaDay(sale.createdAt);
}

function methodLabel(value: string) {
  return METHOD_LABEL[value] || value;
}

async function load() {
  pending.value = true;
  try {
    const data = await api.get<{
      items: PosMySaleDto[];
      total: number;
      page: number;
      limit: number;
      voidedCount: number;
      summary?: SalesSummary;
    }>('/pos/my-sales', {
      date: date.value,
      page: page.value,
      limit,
      sellerId: isAdmin.value && sellerId.value ? sellerId.value : undefined,
      method: method.value || undefined,
      search: search.value.trim() || undefined,
    });
    items.value = data.items;
    total.value = data.total;
    voidedCount.value = data.voidedCount ?? 0;
    page.value = data.page;
    summary.value = data.summary ?? {
      soldTotal: 0,
      saleCount: 0,
      unitCount: 0,
      averageTicket: 0,
      topMethod: null,
    };
  } catch (err: unknown) {
    toast.error(extractApiErrorMessage(err, 'No se pudieron cargar las ventas.'));
  } finally {
    pending.value = false;
  }
}

function isVoided(sale: PosMySaleDto) {
  return sale.receiptVoided || Boolean(sale.receipt?.voidedAt);
}

async function confirmVoid() {
  if (!voidTarget.value || voidReason.value.trim().length < 5) return;
  voidPending.value = true;
  try {
    await api.post(`/pos/sales/${voidTarget.value.id}/void`, {
      reason: voidReason.value.trim(),
    });
    toast.success('Venta anulada.');
    voidTarget.value = null;
    voidReason.value = '';
    detailSale.value = null;
    await load();
  } catch (err: unknown) {
    toast.error(extractApiErrorMessage(err, 'No se pudo anular la venta.'));
  } finally {
    voidPending.value = false;
  }
}

function dropHidden(id: string) {
  const next = items.value.filter((sale) => sale.id !== id);
  if (next.length === items.value.length) return;
  items.value = next;
  total.value = Math.max(0, total.value - 1);
  voidedCount.value = Math.max(0, voidedCount.value - 1);
}

async function confirmHide() {
  if (!hideTarget.value) return;
  const id = hideTarget.value.id;
  hidePending.value = true;
  try {
    await api.post(`/pos/sales/${id}/hide`);
    hideTarget.value = null;
    if (detailSale.value?.id === id) detailSale.value = null;
    dropHidden(id);
    toast.success('Venta eliminada de Mis ventas.');
  } catch (err: unknown) {
    toast.error(extractApiErrorMessage(err, 'No se pudo eliminar la venta.'));
  } finally {
    hidePending.value = false;
  }
}

async function confirmBulkHide() {
  bulkHidePending.value = true;
  try {
    const result = await api.post<{ hidden: number }>('/pos/sales/hide-voided', {
      date: date.value,
      sellerId: isAdmin.value && sellerId.value ? sellerId.value : undefined,
    });
    bulkHideOpen.value = false;
    items.value = items.value.filter((sale) => !isVoided(sale));
    total.value = Math.max(0, total.value - result.hidden);
    voidedCount.value = 0;
    toast.success('Ventas anuladas eliminadas de Mis ventas.');
    await load();
  } catch (err: unknown) {
    toast.error(extractApiErrorMessage(err, 'No se pudieron eliminar las ventas.'));
  } finally {
    bulkHidePending.value = false;
  }
}

function downloadReceipt(sale: PosMySaleDto) {
  if (!sale.receiptId || isVoided(sale)) {
    toast.warning('Esta venta no tiene comprobante disponible.');
    return;
  }
  window.open(
    `${config.public.apiBaseUrl}/receipts/${sale.receiptId}/pdf`,
    '_blank',
  );
}

function formatHour(iso: string) {
  return new Date(iso).toLocaleTimeString('es-CO', {
    timeZone: 'America/Bogota',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString('es-CO', {
    timeZone: 'America/Bogota',
    day: '2-digit',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function onFilterChange() {
  if (page.value !== 1) page.value = 1;
  else void load();
}

function onSearchInput() {
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    onFilterChange();
  }, 300);
}

watch(page, () => {
  void load();
});

onMounted(() => {
  void load();
});

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer);
});
</script>

<template>
  <div class="sales-page">
    <header class="sales-head">
      <div>
        <p class="sales-eyebrow">Punto de venta</p>
        <h1 class="sales-title">Mis ventas ({{ total }})</h1>
      </div>
      <div class="sales-head__actions">
        <button type="button" class="sales-btn sales-btn--ghost" :disabled="pending" @click="load">
          Actualizar
        </button>
        <NuxtLink to="/admin/pos" class="sales-btn sales-btn--primary">
          + Nueva venta
        </NuxtLink>
      </div>
    </header>

    <div class="sales-kpis">
      <article class="sales-card">
        <p class="sales-kpi__label">Total vendido hoy</p>
        <p class="sales-kpi__value">{{ formatCop(summary.soldTotal) }}</p>
        <p class="sales-kpi__sub">{{ summary.saleCount }} ventas del día</p>
      </article>
      <article class="sales-card">
        <p class="sales-kpi__label">Operaciones</p>
        <p class="sales-kpi__value">{{ summary.saleCount }} ventas</p>
        <p class="sales-kpi__sub">{{ summary.unitCount }} unidades entregadas</p>
      </article>
      <article class="sales-card">
        <p class="sales-kpi__label">Ticket promedio</p>
        <p class="sales-kpi__value">{{ formatCop(summary.averageTicket) }}</p>
        <p class="sales-kpi__sub">Por comprobante</p>
      </article>
      <article class="sales-card">
        <p class="sales-kpi__label">Método principal</p>
        <p class="sales-kpi__value">{{ summary.topMethod ? methodLabel(summary.topMethod.method) : '—' }}</p>
        <p class="sales-kpi__sub">
          {{
            summary.topMethod
              ? `${formatCop(summary.topMethod.amount)} · ${summary.topMethod.percent}%`
              : 'Sin pagos'
          }}
        </p>
      </article>
    </div>

    <div class="sales-card sales-filters">
      <label class="sales-field">
        <span>Fecha</span>
        <input v-model="date" type="date" class="sales-input" aria-label="Fecha" @change="onFilterChange">
      </label>
      <label class="sales-field">
        <span>Vendedor (id)</span>
        <input
          v-model="sellerId"
          class="sales-input"
          placeholder="Opcional"
          :disabled="!isAdmin"
          @change="onFilterChange"
        >
      </label>
      <label class="sales-field">
        <span>Método de pago</span>
        <select v-model="method" class="sales-input" @change="onFilterChange">
          <option value="">Todos los métodos</option>
          <option value="EFECTIVO">Efectivo</option>
          <option value="TRANSFERENCIA">Transferencia</option>
          <option value="DATAFONO_BOLD">Datáfono</option>
        </select>
      </label>
      <label class="sales-field">
        <span>Buscar comprobante o cliente</span>
        <input
          v-model="search"
          class="sales-input"
          placeholder="Ej. POS-2026-089 o Sofía..."
          @input="onSearchInput"
        >
      </label>
    </div>

    <div v-if="isAdmin && voidedCount > 0" class="sales-bulk">
      <button type="button" class="sales-btn sales-btn--danger" @click="bulkHideOpen = true">
        Eliminar todas las anuladas
      </button>
    </div>

    <div v-if="pending && !items.length" class="sales-empty">Cargando ventas…</div>

    <div v-else class="sales-card sales-table-wrap">
      <table class="sales-table">
        <thead>
          <tr>
            <th>Comprobante</th>
            <th>Hora</th>
            <th>Cliente</th>
            <th>Artículos</th>
            <th>Método</th>
            <th class="is-right">Total</th>
            <th>Estado</th>
            <th>Acción</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="sale in items" :key="sale.id">
            <td>{{ sale.receiptNumber || sale.readableId }}</td>
            <td>{{ formatHour(sale.createdAt) }}</td>
            <td>{{ sale.customerName }}</td>
            <td>{{ sale.unitCount ?? '—' }}</td>
            <td>{{ sale.methods.map(methodLabel).join(' · ') || 'Sin método' }}</td>
            <td class="is-right">{{ formatCop(sale.total) }}</td>
            <td>
              <span class="sales-pill" :class="isVoided(sale) ? 'is-void' : 'is-ok'">
                {{ isVoided(sale) ? 'Anulada' : 'Completada' }}
              </span>
            </td>
            <td>
              <button type="button" class="sales-link" @click="detailSale = sale">
                Ver detalle
              </button>
            </td>
          </tr>
        </tbody>
      </table>
      <p v-if="!items.length" class="sales-empty">No hay ventas para esta fecha.</p>
    </div>

    <UiPagination
      :page="page"
      :total-pages="totalPages"
      :disabled="pending"
      label="Paginación de ventas"
      @update:page="page = $event"
    />

    <div v-if="detailSale" class="sales-modal-backdrop" @click.self="detailSale = null">
      <div class="sales-modal" role="dialog" aria-modal="true">
        <h2>Detalle de venta</h2>
        <p><strong>{{ detailSale.readableId }}</strong> · {{ formatWhen(detailSale.createdAt) }}</p>
        <p>Cliente: {{ detailSale.customerName }}</p>
        <p v-if="detailSale.receiptNumber">Comprobante: {{ detailSale.receiptNumber }}</p>
        <p>Total: {{ formatCop(detailSale.total) }}</p>
        <p v-if="detailSale.discountAmount">Descuento: {{ formatCop(detailSale.discountAmount) }}</p>
        <p v-if="detailSale.discountReason">Motivo: {{ detailSale.discountReason }}</p>
        <p>Método: {{ detailSale.methods.map(methodLabel).join(' · ') || 'Sin método' }}</p>
        <p v-if="detailSale.sellerName">Vendedor: {{ detailSale.sellerName }}</p>
        <p v-if="isVoided(detailSale)">Estado: Anulada</p>
        <p v-if="detailSale.receipt?.voidReason">{{ detailSale.receipt.voidReason }}</p>
        <div class="sales-modal__actions">
          <button
            type="button"
            class="sales-btn sales-btn--ghost"
            :disabled="!detailSale.receiptId || isVoided(detailSale)"
            @click="downloadReceipt(detailSale)"
          >
            Descargar comprobante
          </button>
          <button
            v-if="canVoid(detailSale)"
            type="button"
            class="sales-btn sales-btn--ghost"
            @click="voidTarget = detailSale"
          >
            Anular
          </button>
          <button
            v-if="isAdmin && isVoided(detailSale)"
            type="button"
            class="sales-btn sales-btn--danger"
            @click="hideTarget = detailSale"
          >
            Eliminar
          </button>
          <button type="button" class="sales-btn sales-btn--ghost" @click="detailSale = null">
            Cerrar
          </button>
        </div>
      </div>
    </div>

    <div v-if="voidTarget" class="sales-modal-backdrop" @click.self="voidTarget = null">
      <div class="sales-modal" role="dialog" aria-modal="true">
        <h2>Anular venta</h2>
        <p>{{ voidTarget.readableId }} · se repone el stock</p>
        <textarea v-model="voidReason" class="sales-textarea" rows="3" maxlength="500" placeholder="Motivo (mínimo 5 caracteres)" />
        <div class="sales-modal__actions">
          <button type="button" class="sales-btn sales-btn--ghost" @click="voidTarget = null">Cancelar</button>
          <button type="button" class="sales-btn sales-btn--primary" :disabled="voidReason.trim().length < 5 || voidPending" @click="confirmVoid">
            {{ voidPending ? 'Anulando…' : 'Anular' }}
          </button>
        </div>
      </div>
    </div>

    <div v-if="hideTarget" class="sales-modal-backdrop" @click.self="hideTarget = null">
      <div class="sales-modal" role="dialog" aria-modal="true">
        <h2>Eliminar venta</h2>
        <p>¿Eliminar esta venta anulada? Ya no aparecerá en Mis ventas.</p>
        <div class="sales-modal__actions">
          <button type="button" class="sales-btn sales-btn--ghost" @click="hideTarget = null">Cancelar</button>
          <button type="button" class="sales-btn sales-btn--danger" :disabled="hidePending" @click="confirmHide">
            {{ hidePending ? 'Eliminando…' : 'Eliminar' }}
          </button>
        </div>
      </div>
    </div>

    <div v-if="bulkHideOpen" class="sales-modal-backdrop" @click.self="bulkHideOpen = false">
      <div class="sales-modal" role="dialog" aria-modal="true">
        <h2>Eliminar ventas anuladas</h2>
        <p>¿Eliminar las {{ voidedCount }} ventas anuladas? Ya no aparecerán en Mis ventas.</p>
        <div class="sales-modal__actions">
          <button type="button" class="sales-btn sales-btn--ghost" @click="bulkHideOpen = false">Cancelar</button>
          <button type="button" class="sales-btn sales-btn--danger" :disabled="bulkHidePending" @click="confirmBulkHide">
            {{ bulkHidePending ? 'Eliminando…' : 'Eliminar' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sales-page {
  display: grid;
  gap: 16px;
  min-width: 0;
  background: #faf7f2;
}

.sales-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
}

.sales-eyebrow {
  margin: 0 0 4px;
  font-size: 11px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #8a7a62;
}

.sales-title {
  margin: 0;
  font-size: 1.55rem;
  color: #2b241c;
}

.sales-head__actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.sales-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 40px;
  padding: 0 16px;
  border-radius: 10px;
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  text-decoration: none;
  cursor: pointer;
}

.sales-btn--ghost {
  border: 1px solid #e8e0d5;
  background: #fff;
  color: #5c4318;
}

.sales-btn--primary {
  border: 0;
  background: #5c4318;
  color: #fff;
}

.sales-btn--danger {
  border: 1px solid #f0b4b4;
  background: #fde8e8;
  color: #b91c1c;
}

.sales-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.sales-kpis {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.sales-card {
  background: #fff;
  border: 1px solid #e8e0d5;
  border-radius: 14px;
  padding: 16px;
  min-width: 0;
}

.sales-kpi__label {
  margin: 0;
  font-size: 12px;
  color: #8a7a62;
}

.sales-kpi__value {
  margin: 8px 0 4px;
  font-size: 1.25rem;
  font-weight: 700;
  color: #2b241c;
}

.sales-kpi__sub {
  margin: 0;
  font-size: 12px;
  color: #6f6458;
}

.sales-filters {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.sales-field {
  display: grid;
  gap: 6px;
  min-width: 0;
}

.sales-field span {
  font-size: 11px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #8a7a62;
}

.sales-input,
.sales-textarea {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  border: 1px solid #e8e0d5;
  border-radius: 10px;
  background: #faf7f2;
  color: #2b241c;
  padding: 0 12px;
}

.sales-input {
  height: 42px;
}

.sales-textarea {
  padding: 10px 12px;
}

.sales-table-wrap {
  overflow-x: auto;
  padding: 0;
}

.sales-table {
  width: 100%;
  border-collapse: collapse;
}

.sales-table th,
.sales-table td {
  padding: 12px 14px;
  text-align: left;
  border-bottom: 1px solid #e8e0d5;
  color: #2b241c;
  font-size: 13px;
  white-space: nowrap;
}

.sales-table th {
  font-size: 11px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #8a7a62;
  font-weight: 600;
}

.sales-table .is-right {
  text-align: right;
}

.sales-pill {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding: 0 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
}

.sales-pill.is-ok {
  background: #e8f6ee;
  color: #1f7a45;
}

.sales-pill.is-void {
  background: #fde8e8;
  color: #b91c1c;
}

.sales-link {
  border: 0;
  background: transparent;
  color: #5c4318;
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  cursor: pointer;
}

.sales-empty {
  margin: 0;
  padding: 18px;
  color: #6f6458;
}

.sales-bulk {
  display: flex;
  justify-content: flex-end;
}

.sales-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgba(43, 36, 28, 0.45);
}

.sales-modal {
  width: min(460px, 100%);
  display: grid;
  gap: 10px;
  padding: 20px;
  background: #fff;
  border: 1px solid #e8e0d5;
  border-radius: 14px;
}

.sales-modal h2,
.sales-modal p {
  margin: 0;
  color: #2b241c;
}

.sales-modal__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

@media (max-width: 1100px) {
  .sales-kpis,
  .sales-filters {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 700px) {
  .sales-head,
  .sales-kpis,
  .sales-filters {
    grid-template-columns: 1fr;
    flex-direction: column;
  }
}
</style>
