<script setup lang="ts">
import type {
  CreateWholesaleAccessDto,
  WholesaleAccessDto,
  WholesaleAccessListDto,
  WholesalerOrderHistoryDto,
  WholesalerReportDto,
} from '@luxtime/shared';
import { extractApiErrorMessage } from '~/utils/api-error';
import { formatCop } from '~/utils/format';

definePageMeta({ middleware: ['admin'], keepalive: true });

const api = useApi();
const toast = useToast();
const { confirm } = useConfirm();

const form = reactive<CreateWholesaleAccessDto>({
  name: '',
  email: '',
  phone: '',
  notes: '',
});

const creating = ref(false);
const deletingId = ref<string | null>(null);
const freshLink = ref('');
const history = ref<Record<string, WholesalerOrderHistoryDto | null>>({});
const historyOpen = ref<Record<string, boolean>>({});

const { data: reportData, refresh: refreshReport } = useAdminCachedData(
  'wholesale-access-report',
  () => api.get<WholesalerReportDto>('/wholesale-access/reports'),
);

const report = computed(() => reportData.value?.items ?? []);

const { data, refresh, pending } = useAdminCachedData('wholesale-access-list', () =>
  api.get<WholesaleAccessListDto>('/wholesale-access'),
);

const items = computed(() => data.value?.items ?? []);

async function createAccess() {
  if (!form.name.trim()) {
    toast.error('El nombre es obligatorio.');
    return;
  }
  creating.value = true;
  try {
    const created = await api.post<WholesaleAccessDto>('/wholesale-access', {
      ...form,
      email: form.email?.trim() || undefined,
    });
    freshLink.value = created.accessUrl ?? '';
    toast.success('Acceso mayorista creado.');
    form.name = '';
    form.email = '';
    form.phone = '';
    form.notes = '';
    await Promise.all([refresh(), refreshReport()]);
  } catch (err: unknown) {
    toast.error(extractApiErrorMessage(err, 'No se pudo crear el acceso.'));
  } finally {
    creating.value = false;
  }
}

async function copyText(value: string) {
  if (!import.meta.client || !value) return;
  await navigator.clipboard.writeText(value);
  toast.success('Enlace copiado.');
}

async function copyLink(item: WholesaleAccessDto) {
  if (item.accessUrl) {
    await copyText(item.accessUrl);
    return;
  }
  toast.error('Este enlace ya fue entregado y sigue activo, pero no está guardado para copiarlo. Genera un link nuevo si necesitas reemplazarlo.');
}

async function toggleActive(item: WholesaleAccessDto) {
  await api.patch(`/wholesale-access/${item.id}`, { isActive: !item.isActive });
  await refresh();
}

async function regenerate(item: WholesaleAccessDto) {
  const created = await api.post<WholesaleAccessDto>(`/wholesale-access/${item.id}/regenerate`);
  freshLink.value = created.accessUrl ?? '';
  toast.success('Nuevo enlace generado. El anterior dejó de funcionar.');
  await refresh();
}

async function toggleHistory(id: string) {
  historyOpen.value[id] = !historyOpen.value[id];
  if (!historyOpen.value[id] || history.value[id]) return;
  history.value[id] = await api.get<WholesalerOrderHistoryDto>(`/wholesale-access/${id}/orders`);
}

async function removeAccess(item: WholesaleAccessDto) {
  if (item.isActive) {
    toast.warning('Revoca el acceso antes de eliminarlo.');
    return;
  }

  const ok = await confirm({
    title: `¿Eliminar a ${item.name}?`,
    message: 'Se borrará el registro y su enlace revocado. Esta acción no se puede deshacer.',
    destructive: true,
    confirmLabel: 'Eliminar',
  });
  if (!ok) return;

  deletingId.value = item.id;
  try {
    await api.del(`/wholesale-access/${item.id}`);
    toast.success('Mayorista eliminado.');
    await refresh();
  } catch (err: unknown) {
    toast.error(extractApiErrorMessage(err, 'No se pudo eliminar el mayorista.'));
  } finally {
    deletingId.value = null;
  }
}

useSeoMeta({ title: 'Mayoristas — LUXTIMEE Admin' });
</script>

<template>
  <div class="admin-records-page">
    <UiSectionHeader
      label="Ventas"
      title="Mayoristas"
      :refreshable="true"
      :refreshing="pending"
      @refresh="refresh()"
    />
    <p class="admin-records-hint">
      Cada socio entra con su enlace privado, sin formulario y sin vencimiento. Generar un link nuevo apaga el anterior al instante.
    </p>

    <p v-if="freshLink" class="admin-records-hint break-all">
      Enlace nuevo: {{ freshLink }}
      <button type="button" class="admin-record-btn" @click="copyText(freshLink)">Copiar</button>
    </p>

    <section class="admin-record-export">
      <h3>Reporte</h3>
      <p class="admin-record-muted">Pedidos confirmados no cancelados, unidades e ingresos por mayorista.</p>
      <div v-if="!report.length" class="admin-record-empty">Sin movimientos confirmados.</div>
      <table v-else class="admin-record-table">
        <thead>
          <tr>
            <th>Mayorista</th>
            <th>Pedidos</th>
            <th>Unidades</th>
            <th>Ingresos</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in report" :key="row.id">
            <td>{{ row.name }}</td>
            <td>{{ row.orders }}</td>
            <td>{{ row.units }}</td>
            <td>{{ formatCop(row.revenue) }}</td>
          </tr>
        </tbody>
      </table>
    </section>

    <section class="admin-record-export">
      <h3>Nuevo acceso</h3>
      <div class="grid gap-3 md:grid-cols-2">
        <UiLuxInput v-model="form.name" placeholder="Nombre del mayorista" />
        <UiLuxInput v-model="form.email" type="email" placeholder="Correo (opcional)" />
        <UiLuxInput v-model="form.phone" placeholder="Teléfono (opcional)" />
        <UiLuxInput v-model="form.notes" placeholder="Notas internas (opcional)" />
      </div>
      <div class="admin-record-actions">
        <button type="button" class="admin-record-btn admin-record-btn--primary" :disabled="creating" @click="createAccess">
          {{ creating ? 'Creando...' : 'Crear acceso' }}
        </button>
      </div>
    </section>

    <div v-if="pending && !items.length" class="admin-record-empty">Cargando mayoristas...</div>

    <div v-else class="admin-records-list">
      <article v-for="item in items" :key="item.id" class="admin-record-card">
        <div class="admin-record-details-inner" style="padding: 16px;">
          <div class="flex flex-wrap justify-between gap-3">
            <div>
              <p class="admin-record-title">{{ item.name }}</p>
              <p v-if="item.email" class="admin-record-muted">{{ item.email }}</p>
              <p v-if="item.phone" class="admin-record-muted">{{ item.phone }}</p>
            </div>
            <UiLuxBadge :tone="item.isActive ? 'pagado' : 'cancelado'">
              {{ item.isActive ? 'Activo' : 'Revocado' }}
            </UiLuxBadge>
          </div>
          <p v-if="item.notes" class="admin-record-muted mt-3">{{ item.notes }}</p>
          <p v-if="item.accessUrl" class="admin-record-muted mt-2 text-xs break-all">{{ item.accessUrl }}</p>
          <p v-else class="admin-record-muted mt-2 text-xs">El enlace ya entregado sigue activo. No está guardado en texto: generar uno nuevo lo reemplaza.</p>
          <div class="admin-record-actions">
            <button type="button" class="admin-record-btn admin-record-btn--primary" @click="copyLink(item)">
              Copiar enlace
            </button>
            <button type="button" class="admin-record-btn" @click="toggleActive(item)">
              {{ item.isActive ? 'Revocar' : 'Reactivar' }}
            </button>
            <button type="button" class="admin-record-btn admin-record-btn--ghost" @click="regenerate(item)">
              Generar nuevo link
            </button>
            <button type="button" class="admin-record-btn admin-record-btn--ghost" @click="toggleHistory(item.id)">
              {{ historyOpen[item.id] ? 'Ocultar historial' : 'Historial' }}
            </button>
            <button
              v-if="!item.isActive"
              type="button"
              class="admin-record-btn admin-record-btn--danger"
              :disabled="deletingId === item.id"
              @click="removeAccess(item)"
            >
              {{ deletingId === item.id ? '...' : 'Eliminar' }}
            </button>
          </div>
          <ul v-if="historyOpen[item.id]" class="admin-record-list">
            <li v-if="!history[item.id]" class="admin-record-muted">Cargando historial...</li>
            <li v-else-if="!history[item.id]?.items.length" class="admin-record-muted">Sin pedidos.</li>
            <li v-for="order in history[item.id]?.items ?? []" :key="order.id" class="admin-record-muted">
              {{ order.readableId }} · {{ order.stage }} {{ order.status || '' }} · {{ order.units }} u · {{ formatCop(order.total) }}
            </li>
          </ul>
        </div>
      </article>
      <p v-if="!items.length" class="admin-record-empty">Aún no hay mayoristas autorizados.</p>
    </div>
  </div>
</template>

<style scoped>
.admin-record-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.admin-record-select {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid rgba(200, 169, 110, 0.2);
  background: rgba(0, 0, 0, 0.35);
  color: inherit;
  font-size: 14px;
}

.admin-record-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 12px;
  font-size: 14px;
}

.admin-record-table th,
.admin-record-table td {
  text-align: left;
  padding: 8px 10px;
  border-bottom: 1px solid rgba(200, 169, 110, 0.15);
}
</style>



