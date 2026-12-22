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
      <span aria-hidden="true">‹</span>
      <span class="sr-only">{{ t('catalog.pagePrev') }}</span>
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
      <span aria-hidden="true">›</span>
      <span class="sr-only">{{ t('catalog.pageNext') }}</span>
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
  min-width: 40px;
  min-height: 40px;
  padding: 0 12px;
  border: 1px solid #e8e0d5;
  border-radius: 10px;
  background: #fff;
  color: #5c4318;
  font-family: var(--font-body);
  font-size: 14px;
  letter-spacing: 0;
  text-transform: none;
  cursor: pointer;
}

.lux-pagination__btn--num {
  min-width: 40px;
  padding: 0 10px;
}

.lux-pagination__btn.is-current {
  background: #5c4318;
  border-color: #5c4318;
  color: #fff;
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
  color: #8a7a62;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

@media (max-width: 768px) {
  .lux-pagination {
    gap: 6px;
    margin-top: 18px;
  }

  .lux-pagination__btn {
    padding: 0 10px;
    font-size: 13px;
  }
}
</style>
