<script setup lang="ts">
withDefaults(defineProps<{
  showBack?: boolean;
  showClose?: boolean;
  backLabel?: string;
  closeLabel?: string;
}>(), {
  showBack: false,
  showClose: false,
  backLabel: 'Volver',
  closeLabel: 'Cerrar',
});

const emit = defineEmits<{ back: []; close: [] }>();

const closeEl = ref<HTMLButtonElement | null>(null);
const backEl = ref<HTMLButtonElement | null>(null);

function focusClose() {
  (closeEl.value ?? backEl.value)?.focus();
}

defineExpose({ focusClose });
</script>

<template>
  <header class="modal-header" @click.stop>
    <div class="modal-header__side modal-header__side--start">
      <button
        v-if="showBack"
        ref="backEl"
        type="button"
        class="modal-header__back"
        :aria-label="backLabel"
        @click="emit('back')"
      >
        <UiBackArrowIcon />
        <span class="modal-header__back-label">{{ backLabel }}</span>
      </button>
    </div>
    <div class="modal-header__center">
      <slot />
    </div>
    <div class="modal-header__side modal-header__side--end">
      <slot name="end" />
      <button
        v-if="showClose"
        ref="closeEl"
        type="button"
        class="modal-header__close"
        :aria-label="closeLabel"
        @click="emit('close')"
      >
        ×
      </button>
    </div>
  </header>
</template>

<style scoped>
.modal-header {
  position: sticky;
  top: 0;
  z-index: 6;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  min-height: 56px;
  padding: 6px 12px;
  padding-top: max(6px, env(safe-area-inset-top));
  padding-left: max(12px, env(safe-area-inset-left));
  padding-right: max(12px, env(safe-area-inset-right));
  background: var(--black-2, #fff);
  color: var(--white, #141414);
  border-bottom: 1px solid rgba(200, 169, 110, 0.35);
  box-shadow: 0 8px 18px rgba(20, 20, 20, 0.06);
}

.modal-header__side {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 44px;
}

.modal-header__side--end {
  margin-left: auto;
  justify-content: flex-end;
}

.modal-header__center {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: var(--font-body, Montserrat, sans-serif);
  font-size: 11px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--white-dim, #3d3d3d);
}

.modal-header__back,
.modal-header__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-width: 44px;
  min-height: 44px;
  padding: 0 10px;
  border: 1px solid rgba(20, 20, 20, 0.12);
  border-radius: 2px;
  background: transparent;
  color: var(--white, #141414);
  cursor: pointer;
  transition: color 0.2s, border-color 0.2s, background 0.2s;
}

.modal-header__close {
  padding: 0;
  font-size: 24px;
  line-height: 1;
}

.modal-header__back svg {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
}

.modal-header__back-label {
  font-family: var(--font-body, Montserrat, sans-serif);
  font-size: 11px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.modal-header__back:hover,
.modal-header__close:hover,
.modal-header__back:focus-visible,
.modal-header__close:focus-visible {
  color: var(--gold-dark, #9a7a45);
  border-color: var(--gold, #c8a96e);
  background: rgba(200, 169, 110, 0.12);
  outline: 2px solid var(--gold, #c8a96e);
  outline-offset: 2px;
}

@media (max-width: 480px) {
  .modal-header__back {
    padding: 0;
  }

  .modal-header__back-label {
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
}
</style>
