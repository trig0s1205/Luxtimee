<script setup lang="ts">
const props = defineProps<{ src?: string | null }>();
useBodyScrollLock(() => Boolean(props.src));
const emit = defineEmits<{ close: [] }>();

function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape') emit('close');
}

watch(() => props.src, (src) => {
  if (!import.meta.client) return;
  if (src) window.addEventListener('keydown', onKey);
  else window.removeEventListener('keydown', onKey);
});

onBeforeUnmount(() => {
  if (import.meta.client) window.removeEventListener('keydown', onKey);
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="src"
      class="admin-image-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label="Vista previa de la imagen"
      @click.self="emit('close')"
    >
      <UiModalHeader show-back show-close @back="emit('close')" @close="emit('close')" />
      <div class="admin-image-lightbox__stage">
        <img :src="src" alt="Vista previa" class="admin-image-lightbox__img">
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.admin-image-lightbox {
  position: fixed;
  inset: 0;
  z-index: 10050;
  display: flex;
  flex-direction: column;
  background: rgba(0, 0, 0, 0.88);
}

.admin-image-lightbox__stage {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.admin-image-lightbox__img {
  max-width: min(92vw, 720px);
  max-height: 100%;
  object-fit: contain;
}
</style>
