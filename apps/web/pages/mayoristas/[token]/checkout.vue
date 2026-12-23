<script setup lang="ts">
import type { CreatePreOrderDto, LegalDocumentsDto, ShippingZoneDto } from '@luxtime/shared';
import {
  depositBreakdownLabel,
  depositCharge,
  meetsWholesaleMinimum,
  wholesaleMinimumCheckoutMessage,
} from '@luxtime/shared';
import { formatCop } from '~/utils/format';
import { STOREFRONT_CACHE_MS } from '~/utils/storefront-cache';
import {
  SHIPPING_CHECKOUT_NOTE_HINT,
  SHIPPING_CHECKOUT_NOTE_PLACEHOLDER,
  SHIPPING_FULL_TEXT,
} from '~/constants/shipping-copy';
import { extractApiErrorMessage } from '~/utils/api-error';

definePageMeta({ middleware: ['wholesale'] });

const cart = useWholesaleCartStore();
const { quote } = useWholesaleQuote();
const api = useApi();
const analytics = useAnalytics();
const { session, fetchSession } = useWholesaleSession();
const { catalog: catalogPath } = useWholesalePaths();

const form = reactive({
  customerName: session.value?.name ?? '',
  customerAddress: '',
  customerPhone: session.value?.phone ?? '',
  shippingZoneId: '',
  consentAccepted: false,
});

const loading = ref(false);
const error = ref('');
const success = ref<{ whatsappUrl: string; orderId?: string } | null>(null);

const { data: zones } = await useCachedAsyncData('wholesale-shipping-zones', () =>
  api.get<ShippingZoneDto[]>('/shipping-zones/public').catch(() => []),
  { staleTime: STOREFRONT_CACHE_MS.static },
);
const { data: legal } = await useCachedAsyncData('wholesale-legal-docs', () =>
  api.get<LegalDocumentsDto>('/settings/legal/public'),
  { staleTime: STOREFRONT_CACHE_MS.static },
);

const selectedZone = computed(() => zones.value?.find((z) => z.id === form.shippingZoneId) ?? null);
const isManualCostZone = computed(() => !!selectedZone.value?.isManualCost);
const manualShippingCost = ref(0);

const shippingCost = computed(() => {
  if (!selectedZone.value) return 0;
  if (selectedZone.value.alwaysFree) return 0;
  if (selectedZone.value.isManualCost) return manualShippingCost.value;
  return selectedZone.value.cost;
});

const total = computed(() => (quote.value?.subtotal ?? cart.subtotal) + shippingCost.value);
const depositAmount = computed(() => depositCharge(cart.unitCount, total.value));

const meetsMinimum = computed(() => meetsWholesaleMinimum(cart.unitCount));
const minimumMessage = computed(() => wholesaleMinimumCheckoutMessage(cart.unitCount));

watch(() => form.shippingZoneId, () => {
  manualShippingCost.value = 0;
});

onMounted(() => {
  cart.hydrate();
  void fetchSession();
});

watch(session, (value) => {
  if (!value) return;
  if (!form.customerName) form.customerName = value.name;
  if (!form.customerPhone && value.phone) form.customerPhone = value.phone;
});


async function submit() {
  error.value = '';
  if (!cart.items.length) {
    error.value = 'El carrito está vacío';
    return;
  }
  if (!meetsMinimum.value) {
    error.value = wholesaleMinimumCheckoutMessage(cart.unitCount);
    return;
  }
  if (!form.consentAccepted) {
    error.value = 'Debe aceptar términos y política de datos';
    return;
  }
  loading.value = true;
  try {
    const payload: CreatePreOrderDto = {
      ...form,
      ...(isManualCostZone.value ? { manualShippingCost: manualShippingCost.value } : {}),
      items: cart.toCheckoutItems(),
    };
    const res = await api.post<{ whatsappUrl: string; order?: { readableId?: string } }>('/pre-orders', payload);
    analytics.track('checkout_complete', { total: total.value, channel: 'wholesale' });
    cart.clear();
    if (!import.meta.client || !res.whatsappUrl) {
      success.value = {
        whatsappUrl: res.whatsappUrl,
        orderId: res.order?.readableId,
      };
      return;
    }

    if (isMobileBrowser()) {
      launchWhatsAppCheckout(res.whatsappUrl);
      return;
    }

    success.value = {
      whatsappUrl: res.whatsappUrl,
      orderId: res.order?.readableId,
    };
  } catch (e: unknown) {
    error.value = extractApiErrorMessage(e, 'No se pudo crear el pre-pedido');
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="mayoristas-page px-6 md:px-16 py-12 max-w-2xl mx-auto">
    <UiSectionHeader label="Mayorista" title="Checkout mayorista" heading="h1" />

    <CheckoutSuccessPanel
      v-if="success"
      :whatsapp-url="success.whatsappUrl"
      :order-id="success.orderId"
      note=""
    />

    <div v-else-if="!cart.items.length" class="text-center py-16 text-lux-white-dim">
      No hay productos en el carrito.
      <NuxtLink :to="catalogPath" class="block mt-4 text-lux-gold">Volver al catálogo mayorista</NuxtLink>
    </div>

    <form v-else class="checkout-form space-y-5" autocomplete="on" @submit.prevent="submit">
      <UiLuxInput id="wholesale-checkout-name" v-model="form.customerName" autocomplete="name" placeholder="Nombre completo" required />
      <UiLuxInput id="wholesale-checkout-address" v-model="form.customerAddress" autocomplete="street-address" placeholder="Dirección de entrega" required />
      <UiLuxInput id="wholesale-checkout-phone" v-model="form.customerPhone" type="tel" autocomplete="tel" placeholder="Teléfono / WhatsApp" required />

      <div class="space-y-4 border border-lux-gold/10 p-4">
        <p class="text-xs uppercase tracking-widest text-lux-white-dim">Notas de entrega (opcional)</p>
        <p class="text-xs text-lux-white-dim leading-relaxed">{{ SHIPPING_CHECKOUT_NOTE_HINT }}</p>
        <div v-for="item in cart.items" :key="item.watchId" class="space-y-2">
          <label class="text-sm text-lux-white-dim" :for="`wholesale-note-${item.watchId}`">
            {{ item.productName }}
          </label>
          <textarea
            :id="`wholesale-note-${item.watchId}`"
            :value="item.deliveryNote ?? ''"
            rows="2"
            maxlength="500"
            :placeholder="SHIPPING_CHECKOUT_NOTE_PLACEHOLDER"
            class="w-full bg-lux-black-2 border border-lux-gold/20 px-4 py-3 text-sm resize-y"
            @input="cart.setDeliveryNote(item.watchId, ($event.target as HTMLTextAreaElement).value)"
          />
        </div>
      </div>

      <label class="block text-xs uppercase tracking-widest text-lux-white-dim" for="wholesale-checkout-shipping">Zona de envío</label>
      <select
        id="wholesale-checkout-shipping"
        v-model="form.shippingZoneId"
        required
        class="w-full bg-lux-black-2 border border-lux-gold/20 px-4 py-3 text-sm"
      >
        <option value="" disabled>Seleccione zona</option>
        <option v-for="zone in zones" :key="zone.id" :value="zone.id">
          {{ zone.name }}{{ zone.isManualCost ? ' — Costo manual' : ` — ${formatCop(zone.cost)}` }}
        </option>
      </select>

      <div v-if="isManualCostZone" class="space-y-2">
        <label class="block text-xs uppercase tracking-widest text-lux-white-dim" for="wholesale-manual-shipping">
          Costo de envío (COP) <span class="text-lux-gold">*</span>
        </label>
        <input
          id="wholesale-manual-shipping"
          v-model.number="manualShippingCost"
          type="number"
          min="0"
          step="1000"
          required
          placeholder="Ej. 25000"
          class="w-full bg-lux-black-2 border border-lux-gold/20 px-4 py-3 text-sm"
        >
      </div>

      <div class="border border-lux-gold/15 p-4 text-sm space-y-2">
        <p>Subtotal mayorista: {{ formatCop(quote?.subtotal ?? cart.subtotal) }}</p>
        <p>Envío: {{ formatCop(shippingCost) }}</p>
        <p class="font-display text-xl text-lux-gold">Total: {{ formatCop(total) }}</p>
        <p>Abono para confirmar: {{ formatCop(depositAmount) }} ({{ depositBreakdownLabel(cart.unitCount) }})</p>
        <p class="text-xs text-lux-white-dim">El abono es de $10.000 por reloj, igual que al detal. El saldo se paga antes de la entrega.</p>
        <p class="text-xs text-lux-white-dim">{{ SHIPPING_FULL_TEXT }}</p>
      </div>

      <UiLuxCheckbox v-model="form.consentAccepted">
        Acepto los Términos y Condiciones y la Política de Tratamiento de Datos (Ley 1581 de 2012).
      </UiLuxCheckbox>
      <details v-if="legal" class="text-xs text-lux-white-dim">
        <summary class="cursor-pointer mb-2">Ver borradores legales</summary>
        <p class="mb-2">{{ legal.termsDraft }}</p>
        <p>{{ legal.privacyDraft }}</p>
      </details>

      <p v-if="!meetsMinimum" class="text-amber-400 text-sm">
        {{ minimumMessage }}
      </p>

      <p v-if="error" class="text-red-400 text-sm">{{ error }}</p>

      <UiLuxButton type="submit" class="w-full" :disabled="loading || !meetsMinimum">
        {{ loading ? 'Procesando…' : 'Comprar por WhatsApp' }}
      </UiLuxButton>
    </form>
  </div>
</template>
