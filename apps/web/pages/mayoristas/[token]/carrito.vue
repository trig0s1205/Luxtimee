<script setup lang="ts">
import { formatCop } from '~/utils/format';

definePageMeta({ middleware: ['wholesale'] });

const cart = useWholesaleCartStore();
const { catalog: catalogPath, checkout: checkoutPath } = useWholesalePaths();
const { catalog, quote } = useWholesaleQuote();

onMounted(() => cart.hydrate());


const WHOLESALE_MIN = 4;
const meetsMinimum = computed(() => cart.unitCount >= WHOLESALE_MIN);
const remaining = computed(() => WHOLESALE_MIN - cart.unitCount);

function linePackage(watchId: string) {
  return quote.value?.lines.find((line) => line.watchId === watchId)?.packageName ?? '';
}
</script>

<template>
  <div class="mayoristas-page px-6 md:px-16 py-12 max-w-4xl mx-auto">
    <UiSectionHeader label="Mayorista" title="Tu carrito mayorista" heading="h1" />

    <div v-if="!cart.items.length" class="text-center py-20 text-lux-white-dim">
      <p class="mb-6">Tu carrito mayorista está vacío.</p>
      <NuxtLink :to="catalogPath"><UiLuxButton>Ver catálogo mayorista</UiLuxButton></NuxtLink>
    </div>

    <div v-else class="space-y-4">
      <article
        v-for="item in cart.items"
        :key="item.watchId"
        class="flex gap-4 border border-lux-gold/15 p-4 bg-lux-black-2"
      >
        <img v-if="item.productImage" :src="item.productImage" :alt="item.productName" class="w-24 h-24 object-contain bg-lux-black-3" />
        <div class="flex-1">
          <h3 class="font-display text-xl">{{ item.productName }}</h3>
          <p class="text-lux-gold font-display text-lg mt-1">{{ formatCop(cart.unitPrice(item)) }}</p>
          <p v-if="linePackage(item.watchId)" class="text-xs text-lux-gold mt-1">
            Paquete {{ linePackage(item.watchId) }}
          </p>
          <WholesaleExtraPicker
            class="mt-3"
            :extras="catalog?.extras ?? []"
            :selected="item.extras ?? []"
            @change="cart.setExtra(item.watchId, $event)"
          />
          <div class="flex items-center gap-3 mt-3">
            <button type="button" class="w-8 h-8 border border-lux-gold/30" @click="cart.setQuantity(item.watchId, item.quantity - 1)">−</button>
            <span>{{ item.quantity }}</span>
            <button type="button" class="w-8 h-8 border border-lux-gold/30" @click="cart.setQuantity(item.watchId, item.quantity + 1)">+</button>
            <button type="button" class="ml-auto text-xs uppercase tracking-widest text-lux-white-dim hover:text-red-400" @click="cart.remove(item.watchId)">Quitar</button>
          </div>
        </div>
      </article>

      <div
        v-for="offer in quote?.offers ?? []"
        :key="offer.id"
        class="border border-lux-gold/20 px-4 py-3 text-sm"
      >
        <p class="text-lux-gold">{{ offer.name }} · {{ formatCop(offer.unitPrice) }} por reloj desde {{ offer.minQuantity }} {{ offer.minQuantity === 1 ? 'unidad' : 'unidades' }}</p>
        <p v-if="offer.applied" class="text-lux-white-dim">Aplicado en este carrito.</p>
        <p v-else class="text-lux-white-dim">Llevas {{ offer.qualifyingQuantity }} de {{ offer.minQuantity }}.</p>
      </div>

      <div
        v-if="!meetsMinimum"
        class="border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-300"
      >
        Faltan {{ remaining }} unidad{{ remaining === 1 ? '' : 'es' }} para el mínimo mayorista ({{ WHOLESALE_MIN }} unidades).
      </div>

      <div class="border-t border-lux-gold/20 pt-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p class="text-sm text-lux-white-dim">Subtotal mayorista</p>
          <p class="font-display text-3xl text-lux-gold">{{ formatCop(cart.subtotal) }}</p>
          <UiLuxBadge tone="mayorista">MAYORISTA</UiLuxBadge>
        </div>
        <NuxtLink v-if="meetsMinimum" :to="checkoutPath">
          <UiLuxButton>Ir al checkout</UiLuxButton>
        </NuxtLink>
        <UiLuxButton v-else disabled>Ir al checkout</UiLuxButton>
      </div>
    </div>
  </div>
</template>
