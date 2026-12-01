<script setup lang="ts">
import { catalogPageList } from '~/utils/pos-catalog';

const props = withDefaults(defineProps<{
  page: number;
  totalPages: number;
  disabled?: boolean;
  label?: string;
}>(), {
  disabled: false,
  label: 'Paginación',
});

const emit = defineEmits<{
  'update:page': [page: number];
}>();

const { t } = useLocale();
const compact = ref(false);

function syncCompact() {
  compact.value = window.matchMedia('(max-width: 768px)').matches;
}

onMounted(() => {
  syncCompact();
  window.addEventListener('resize', syncCompact, { passive: true });
});

onUnmounted(() => {
  window.removeEventListener('resize', syncCompact);
});

const entries = computed(() => catalogPageList(
  props.page,
  props.totalPages,
  { siblings: compact.value ? 0 : 1 },
));

function go(next: number) {
  if (props.disabled) return;
  if (!Number.isInteger(next) || next < 1 || next > props.totalPages || next === props.page) return;
  emit('update:page', next);
}
</script>

<template>
  <nav v-if="totalPages > 1" class="lux-pagination" :aria-label="label">
    <button
      type="button"
      class="lux-pagination__btn"
      :disabled="disabled || page <= 1"
      @click="go(page - 1)"
    >
      {{ t('catalog.pagePrev') }}
    </button>
    <template v-for="(entry, index) in entries" :key="`${entry}-${index}`">
      <span v-if="entry === '…'" class="lux-pagination__ellipsis" aria-hidden="true">…</span>
      <button
        v-else
        type="button"
        class="lux-pagination__btn lux-pagination__btn--num"
        :class="{ 'is-current': entry === page }"
        :aria-current="entry === page ? 'page' : undefined"
        :disabled="disabled"
        @click="go(entry)"
      >
        {{ entry }}
      </button>
    </template>
    <button
      type="button"
      class="lux-pagination__btn"
      :disabled="disabled || page >= totalPages"
      @click="go(page + 1)"
    >
      {{ t('catalog.pageNext') }}
    </button>
  </nav>
</template>

<style scoped>
.lux-pagination {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px;
  max-width: 100%;
  margin-top: 28px;
  padding: 0 12px 8px;
}

.lux-pagination__btn {
  min-height: 44px;
  padding: 0 14px;
  border: 1px solid rgba(200, 169, 110, 0.35);
  border-radius: 999px;
  background: transparent;
  color: var(--gold, #c8a96e);
  font-family: var(--font-body);
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  cursor: pointer;
}

.lux-pagination__btn--num {
  min-width: 44px;
  padding: 0 10px;
  letter-spacing: 0.04em;
  text-transform: none;
}

.lux-pagination__btn.is-current {
  background: linear-gradient(135deg, rgba(226, 201, 138, 0.95), rgba(154, 122, 69, 0.95));
  border-color: transparent;
  color: var(--black, #141414);
  font-weight: 700;
}

.lux-pagination__btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.lux-pagination__btn.is-current:disabled {
  opacity: 1;
  cursor: default;
}

.lux-pagination__ellipsis {
  min-width: 1.25rem;
  text-align: center;
  color: var(--white-dim, rgba(255, 255, 255, 0.55));
  letter-spacing: 0.08em;
}

@media (max-width: 768px) {
  .lux-pagination {
    gap: 6px;
    margin-top: 18px;
  }

  .lux-pagination__btn {
    padding: 0 12px;
    font-size: 10px;
    letter-spacing: 0.08em;
  }
}
</style>
