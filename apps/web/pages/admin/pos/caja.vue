<script setup lang="ts">
import type {
  PosCashClosingDto,
  PosCashClosingPreviewDto,
  PosCashClosingsPageDto,
  PosCashSaleLineDto,
} from '@luxtime/shared';
import { cashClosingNoteValid, expectedDrawerCash } from '@luxtime/shared';
import { extractApiErrorMessage } from '~/utils/api-error';
import { formatCop } from '~/utils/format';

definePageMeta({ middleware: ['admin'] });
useSeoMeta({ title: 'Cierre de caja — LUXTIMEE Admin' });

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
};

const api = useApi();
const auth = useAuthStore();
const toast = useToast();
const { confirm } = useConfirm();

const date = ref(bogotaToday());
const openingCash = ref(0);
const countedCash = ref(0);
const notes = ref('');
const saving = ref(false);
const loading = ref(false);
const preview = ref<PosCashClosingPreviewDto | null>(null);
const history = ref<PosCashClosingDto[]>([]);
const historyTotal = ref(0);
const historyPage = ref(1);
const historyLimit = 10;
const expandedId = ref<string | null>(null);
const from = ref('');
const to = ref('');
const showOutflow = ref(false);
const outflowName = ref('');
const outflowAmount = ref<number | null>(null);
const outflowNotes = ref('');
const savingOutflow = ref(false);

const isAdmin = computed(() => auth.isStaff);
const liveExpected = computed(() =>
  expectedDrawerCash(
    Number(openingCash.value) || 0,
    preview.value?.totalCash ?? 0,
    preview.value?.cashOutTotal ?? 0,
  ),
);
const expectedCash = computed(() =>
  preview.value?.alreadyClosed && preview.value.closing
    ? preview.value.closing.expectedCash
    : liveExpected.value,
);
const difference = computed(() =>
  preview.value?.alreadyClosed && preview.value.closing
    ? preview.value.closing.difference
    : (Number(countedCash.value) || 0) - expectedCash.value,
);
const noteTooShort = computed(
  () =>
    !preview.value?.alreadyClosed &&
    !cashClosingNoteValid(difference.value, notes.value),
);
const diffClass = computed(() => {
  if (difference.value === 0) return 'is-ok';
  if (difference.value > 0) return 'is-over';
  return 'is-short';
});

async function loadPreview() {
  loading.value = true;
  try {
    preview.value = await api.get<PosCashClosingPreviewDto>(
      '/pos/cash-closing/preview',
      { date: date.value },
    );
    if (preview.value.alreadyClosed && preview.value.closing) {
      openingCash.value = preview.value.closing.openingCash;
      countedCash.value = preview.value.closing.countedCash;
      notes.value = preview.value.closing.notes ?? '';
    } else if (!preview.value.alreadyClosed) {
      openingCash.value = 0;
      countedCash.value = 0;
      notes.value = '';
    }
  } catch (err: unknown) {
    toast.error(extractApiErrorMessage(err, 'No se pudo cargar el preview.'));
  } finally {
    loading.value = false;
  }
}

async function loadHistory() {
  try {
    const path = isAdmin.value ? '/pos/cash-closings' : '/pos/cash-closings/mine';
    const page = await api.get<PosCashClosingsPageDto>(path, {
      from: isAdmin.value ? from.value || undefined : undefined,
      to: isAdmin.value ? to.value || undefined : undefined,
      page: historyPage.value,
      limit: historyLimit,
    });
    history.value = page.items;
    historyTotal.value = page.total;
  } catch (err: unknown) {
    history.value = [];
    historyTotal.value = 0;
    if (isAdmin.value) {
      toast.error(extractApiErrorMessage(err, 'No se pudieron cargar los cierres.'));
    }
  }
}

async function registerOutflow() {
  const name = outflowName.value.trim();
  const amount = Number(outflowAmount.value);
  if (!name || !Number.isInteger(amount) || amount <= 0) {
    toast.warning('Indica concepto y un monto mayor a 0.');
    return;
  }
  savingOutflow.value = true;
  try {
    await api.post('/pos/cash-outs', {
      date: date.value,
      name,
      amount,
      notes: outflowNotes.value.trim() || undefined,
    });
    outflowName.value = '';
    outflowAmount.value = null;
    outflowNotes.value = '';
    showOutflow.value = false;
    toast.success('Salida registrada en Gastos.');
    await loadPreview();
  } catch (err: unknown) {
    toast.error(extractApiErrorMessage(err, 'No se pudo registrar la salida.'));
  } finally {
    savingOutflow.value = false;
  }
}

async function submitClosing() {
  if (preview.value?.alreadyClosed) {
    toast.warning('Ya registraste el cierre de este día.');
    return;
  }
  const ok = await confirm({
    title: 'Cerrar caja',
    message: `¿Confirmar cierre con diferencia ${formatCop(difference.value)}?`,
    confirmLabel: 'Cerrar caja',
  });
  if (!ok) return;
  saving.value = true;
  try {
    await api.post<PosCashClosingDto>('/pos/cash-closing', {
      date: date.value,
      openingCash: Number(openingCash.value) || 0,
      countedCash: Number(countedCash.value) || 0,
      notes: notes.value.trim() || undefined,
    });
    toast.success('Cierre de caja guardado.');
    await Promise.all([loadPreview(), loadHistory()]);
  } catch (err: unknown) {
    toast.error(extractApiErrorMessage(err, 'No se pudo guardar el cierre.'));
  } finally {
    saving.value = false;
  }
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

const historyPages = computed(() => Math.max(1, Math.ceil(historyTotal.value / historyLimit)));

const saleGroups = computed(() => {
  const cash = preview.value?.salesByMethod.cash ?? [];
  const transfer = preview.value?.salesByMethod.transfer ?? [];
  const card = preview.value?.salesByMethod.card ?? [];
  const pack = (key: string, label: string, rows: PosCashSaleLineDto[]) => ({
    key,
    label,
    rows,
    subtotal: rows.reduce((sum, row) => sum + row.portion, 0),
  });
  return [
    pack('cash', 'Efectivo', cash),
    pack('transfer', 'Transferencias', transfer),
    pack('card', 'Datáfono', card),
  ];
});

const daySales = computed(() => {
  const map = new Map<string, {
    orderId: string;
    customerName: string;
    receipt: string;
    methods: string[];
    amount: number;
  }>();
  for (const group of saleGroups.value) {
    for (const sale of group.rows) {
      const current = map.get(sale.orderId);
      if (!current) {
        map.set(sale.orderId, {
          orderId: sale.orderId,
          customerName: sale.customerName,
          receipt: sale.receiptNumber || sale.readableId,
          methods: [METHOD_LABEL[sale.method] || group.label],
          amount: sale.total,
        });
      } else if (!current.methods.includes(METHOD_LABEL[sale.method] || group.label)) {
        current.methods.push(METHOD_LABEL[sale.method] || group.label);
      }
    }
  }
  return [...map.values()];
});

function saleRef(sale: PosCashSaleLineDto) {
  return sale.receiptNumber || sale.readableId;
}

const config = useRuntimeConfig();

function downloadClosingPdf(id: string) {
  window.open(`${config.public.apiBaseUrl}/pos/cash-closings/${id}/pdf`, '_blank');
}

onMounted(async () => {
  await Promise.all([loadPreview(), loadHistory()]);
});
</script>

<template>
  <div class="caja-page">
    <header class="caja-head">
      <div>
        <p class="caja-eyebrow">Punto de venta</p>
        <h1 class="caja-title">Cierre de caja</h1>
      </div>
      <div class="caja-head__actions">
        <input
          v-model="date"
          type="date"
          class="caja-input"
          aria-label="Fecha"
          @change="loadPreview"
        >
        <button type="button" class="caja-btn caja-btn--ghost" :disabled="loading" @click="loadPreview">
          Actualizar
        </button>
      </div>
    </header>

    <div class="caja-banner">
      <span class="caja-banner__icon" aria-hidden="true">i</span>
      <p>Las ventas anuladas después del cierre no modifican el cierre guardado.</p>
    </div>

    <div class="caja-kpis">
      <article class="caja-card">
        <p class="caja-kpi__label">Efectivo</p>
        <p class="caja-kpi__value">{{ formatCop(preview?.totalCash ?? 0) }}</p>
      </article>
      <article class="caja-card">
        <p class="caja-kpi__label">Transferencias</p>
        <p class="caja-kpi__value">{{ formatCop(preview?.totalTransfer ?? 0) }}</p>
      </article>
      <article class="caja-card">
        <p class="caja-kpi__label">Datáfono</p>
        <p class="caja-kpi__value">{{ formatCop(preview?.totalCard ?? 0) }}</p>
      </article>
      <article class="caja-card">
        <p class="caja-kpi__label">Total ventas</p>
        <p class="caja-kpi__value">{{ formatCop(preview?.totalSales ?? 0) }}</p>
        <p class="caja-kpi__sub">{{ preview?.salesCount ?? 0 }} ventas</p>
      </article>
      <article class="caja-card">
        <p class="caja-kpi__label">Salidas</p>
        <p class="caja-kpi__value is-out">{{ formatCop(preview?.cashOutTotal ?? 0) }}</p>
      </article>
    </div>

    <div class="caja-body">
      <div class="caja-col">
        <form class="caja-card" @submit.prevent="submitClosing">
          <h2>{{ preview?.alreadyClosed ? 'Cierre ya registrado' : 'Registrar cierre' }}</h2>
          <label class="caja-field">
            <span>Apertura (efectivo)</span>
            <input
              v-model.number="openingCash"
              type="number"
              min="0"
              step="1"
              class="caja-input"
              :disabled="preview?.alreadyClosed"
            >
          </label>
          <label class="caja-field">
            <span>Contado en caja</span>
            <input
              v-model.number="countedCash"
              type="number"
              min="0"
              step="1"
              class="caja-input"
              :disabled="preview?.alreadyClosed"
            >
          </label>
          <div class="caja-expected">
            <span>Esperado / diferencia</span>
            <div class="caja-expected__row">
              <strong>{{ formatCop(expectedCash) }}</strong>
              <span class="caja-pill" :class="diffClass">Dif. {{ formatCop(difference) }}</span>
            </div>
          </div>
          <label class="caja-field">
            <span>Notas</span>
            <textarea
              v-model="notes"
              rows="3"
              maxlength="500"
              class="caja-textarea"
              :disabled="preview?.alreadyClosed"
              :required="noteTooShort"
            />
            <p v-if="noteTooShort" class="caja-hint">Explica por qué sobra o falta dinero</p>
          </label>
          <button
            type="submit"
            class="caja-btn caja-btn--primary caja-btn--block"
            :disabled="saving || preview?.alreadyClosed || noteTooShort"
          >
            {{
              preview?.alreadyClosed
                ? 'Ya cerrado'
                : saving
                  ? 'Guardando…'
                  : 'Cerrar caja'
            }}
          </button>
        </form>

        <section class="caja-card">
          <div class="caja-card__head">
            <h2>Salidas de caja del día</h2>
            <button type="button" class="caja-btn caja-btn--ghost" @click="showOutflow = !showOutflow">
              + Registrar salida
            </button>
          </div>
          <form v-if="showOutflow" class="caja-out-form" @submit.prevent="registerOutflow">
            <label class="caja-field">
              <span>Concepto</span>
              <input v-model="outflowName" maxlength="120" required class="caja-input">
            </label>
            <label class="caja-field">
              <span>Monto</span>
              <input v-model.number="outflowAmount" type="number" min="1" step="1" required class="caja-input">
            </label>
            <label class="caja-field">
              <span>Notas</span>
              <textarea v-model="outflowNotes" rows="2" maxlength="500" class="caja-textarea" />
            </label>
            <button type="submit" class="caja-btn caja-btn--primary" :disabled="savingOutflow">
              {{ savingOutflow ? 'Guardando…' : 'Guardar salida' }}
            </button>
          </form>
          <table class="caja-table">
            <thead>
              <tr>
                <th>Hora</th>
                <th>Concepto</th>
                <th class="is-right">Monto</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in preview?.cashOuts ?? []" :key="row.id">
                <td>{{ formatHour(row.createdAt) }}</td>
                <td>{{ row.name }}</td>
                <td class="is-right is-out">- {{ formatCop(row.amount) }}</td>
              </tr>
            </tbody>
          </table>
          <p v-if="!(preview?.cashOuts.length)" class="caja-empty">Sin salidas en efectivo este día.</p>
        </section>
      </div>

      <div class="caja-col">
        <section class="caja-card">
          <div class="caja-card__head">
            <h2>Ventas del día</h2>
            <NuxtLink to="/admin/pos/mis-ventas" class="caja-link">Ver todas</NuxtLink>
          </div>
          <article v-for="sale in daySales" :key="sale.orderId" class="caja-sale">
            <div>
              <p class="caja-sale__name">{{ sale.customerName }}</p>
              <p class="caja-sale__meta">{{ sale.receipt }} · {{ sale.methods.join(' · ') }}</p>
            </div>
            <strong>{{ formatCop(sale.amount) }}</strong>
          </article>
          <p v-if="!daySales.length" class="caja-empty">Sin ventas.</p>
          <section v-if="preview?.voidedSales.length" class="caja-voided">
            <h3>Anuladas (no cuentan)</h3>
            <article v-for="sale in preview.voidedSales" :key="'void-' + sale.orderId" class="caja-sale">
              <div>
                <p class="caja-sale__name">{{ sale.customerName }}</p>
                <p class="caja-sale__meta">{{ formatWhen(sale.paidAt) }} · {{ saleRef(sale) }}</p>
              </div>
              <strong>{{ formatCop(sale.total) }}</strong>
            </article>
          </section>
        </section>

        <section class="caja-card">
          <h2>Historial de cierres</h2>
          <div v-if="isAdmin" class="caja-history-filters">
            <label class="caja-field">
              <span>Desde</span>
              <input v-model="from" type="date" class="caja-input" aria-label="Desde">
            </label>
            <label class="caja-field">
              <span>Hasta</span>
              <input v-model="to" type="date" class="caja-input" aria-label="Hasta">
            </label>
            <button type="button" class="caja-btn caja-btn--ghost" @click="historyPage = 1; loadHistory()">
              Filtrar
            </button>
          </div>
          <table class="caja-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th class="is-right">Total</th>
                <th class="is-right">Dif.</th>
              </tr>
            </thead>
            <tbody>
              <template v-for="row in history" :key="row.id">
                <tr class="caja-history-row" @click="expandedId = expandedId === row.id ? null : row.id">
                  <td>{{ row.businessDate }}</td>
                  <td class="is-right">{{ formatCop(row.totalSales) }}</td>
                  <td class="is-right" :class="row.difference < 0 ? 'is-out' : 'is-ok'">
                    {{ formatCop(row.difference) }}
                  </td>
                </tr>
                <tr v-if="expandedId === row.id">
                  <td colspan="3" class="caja-history-detail">
                    <p>{{ row.userName || row.userId }} · {{ row.salesCount }} ventas</p>
                    <p>Apertura {{ formatCop(row.openingCash) }} · Contado {{ formatCop(row.countedCash) }} · Esperado {{ formatCop(row.expectedCash) }}</p>
                    <p>{{ row.notes || 'Sin notas' }}</p>
                    <button type="button" class="caja-btn caja-btn--ghost" @click="downloadClosingPdf(row.id)">
                      Descargar PDF
                    </button>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
          <p v-if="!history.length" class="caja-empty">Todavía no hay cierres guardados.</p>
          <UiPagination
            :page="historyPage"
            :total-pages="historyPages"
            label="Paginación de cierres"
            @update:page="historyPage = $event; loadHistory()"
          />
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
.caja-page {
  display: grid;
  gap: 16px;
  min-width: 0;
  background: #faf7f2;
}

.caja-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
}

.caja-eyebrow {
  margin: 0 0 4px;
  font-size: 11px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #8a7a62;
}

.caja-title {
  margin: 0;
  font-size: 1.55rem;
  color: #2b241c;
}

.caja-head__actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

.caja-banner {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  background: #fff;
  border: 1px solid #e8e0d5;
  border-radius: 14px;
  color: #5c4318;
}

.caja-banner p {
  margin: 0;
}

.caja-banner__icon {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 999px;
  background: #f3eee3;
  font-size: 12px;
  font-weight: 700;
}

.caja-kpis {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;
}

.caja-card {
  display: grid;
  gap: 12px;
  min-width: 0;
  padding: 16px;
  background: #fff;
  border: 1px solid #e8e0d5;
  border-radius: 14px;
}

.caja-card h2,
.caja-card h3 {
  margin: 0;
  color: #2b241c;
}

.caja-card__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.caja-kpi__label,
.caja-kpi__sub {
  margin: 0;
  font-size: 12px;
  color: #8a7a62;
}

.caja-kpi__value {
  margin: 8px 0 0;
  font-size: 1.2rem;
  font-weight: 700;
  color: #2b241c;
}

.caja-kpi__value.is-out,
.is-out {
  color: #b91c1c;
}

.is-ok {
  color: #1f7a45;
}

.caja-body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}

.caja-col {
  display: grid;
  gap: 16px;
  min-width: 0;
}

.caja-field {
  display: grid;
  gap: 6px;
}

.caja-field span,
.caja-expected span {
  font-size: 11px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #8a7a62;
}

.caja-input,
.caja-textarea {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  border: 1px solid #e8e0d5;
  border-radius: 10px;
  background: #faf7f2;
  color: #2b241c;
  padding: 0 12px;
}

.caja-input {
  height: 42px;
}

.caja-textarea {
  padding: 10px 12px;
}

.caja-expected {
  display: grid;
  gap: 8px;
  padding: 12px;
  background: #faf7f2;
  border: 1px solid #e8e0d5;
  border-radius: 12px;
}

.caja-expected__row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.caja-pill {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding: 0 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
}

.caja-pill.is-ok {
  background: #e8f6ee;
  color: #1f7a45;
}

.caja-pill.is-over {
  background: #fff4e5;
  color: #b45309;
}

.caja-pill.is-short {
  background: #fde8e8;
  color: #b91c1c;
}

.caja-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 40px;
  padding: 0 16px;
  border-radius: 10px;
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  cursor: pointer;
}

.caja-btn--ghost {
  border: 1px solid #e8e0d5;
  background: #fff;
  color: #5c4318;
}

.caja-btn--primary {
  border: 0;
  background: #5c4318;
  color: #fff;
}

.caja-btn--block {
  width: 100%;
}

.caja-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.caja-link {
  color: #5c4318;
  font-size: 11px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  text-decoration: none;
}

.caja-table {
  width: 100%;
  border-collapse: collapse;
}

.caja-table th,
.caja-table td {
  padding: 10px 0;
  text-align: left;
  border-bottom: 1px solid #e8e0d5;
  color: #2b241c;
  font-size: 13px;
}

.caja-table th {
  font-size: 11px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #8a7a62;
}

.caja-table .is-right {
  text-align: right;
}

.caja-history-row {
  cursor: pointer;
}

.caja-history-detail {
  color: #6f6458;
}

.caja-history-detail p {
  margin: 0 0 6px;
}

.caja-sale {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 0;
  border-top: 1px solid #e8e0d5;
}

.caja-sale__name,
.caja-sale__meta {
  margin: 0;
}

.caja-sale__name {
  font-weight: 700;
  color: #2b241c;
}

.caja-sale__meta {
  font-size: 12px;
  color: #6f6458;
}

.caja-voided {
  opacity: 0.7;
}

.caja-empty,
.caja-hint {
  margin: 0;
  font-size: 13px;
}

.caja-empty {
  color: #6f6458;
}

.caja-hint {
  color: #b91c1c;
}

.caja-out-form,
.caja-history-filters {
  display: grid;
  gap: 10px;
}

.caja-history-filters {
  grid-template-columns: 1fr 1fr auto;
  align-items: end;
}

@media (max-width: 1100px) {
  .caja-kpis,
  .caja-body {
    grid-template-columns: 1fr 1fr;
  }
}

@media (max-width: 700px) {
  .caja-head,
  .caja-head__actions,
  .caja-kpis,
  .caja-body,
  .caja-history-filters {
    grid-template-columns: 1fr;
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
