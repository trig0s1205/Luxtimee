<script setup lang="ts">
import {
  ZOOM_MAX,
  ZOOM_MIN,
  canCloseOnBackdrop,
  canSwipeNavigate,
  clampPan,
  clampZoom,
  stepViewerIndex,
  toggleZoomScale,
  zoomAtPoint,
  zoomCloudinaryUrl,
} from '~/utils/watch-zoom';

const props = defineProps<{
  slides: { key: string; src: string; label: string }[];
  startIndex: number;
  alt: string;
}>();

const emit = defineEmits<{ close: [] }>();

const index = ref(0);
const scale = ref(1);
const tx = ref(0);
const ty = ref(0);
const stageEl = ref<HTMLElement | null>(null);
const imgEl = ref<HTMLImageElement | null>(null);
const rootEl = ref<HTMLElement | null>(null);
const headerRef = ref<{ focusClose: () => void } | null>(null);

let previousOverflow = '';
let restoreFocus: HTMLElement | null = null;
const pointers = new Map<number, { x: number; y: number }>();
let pinchStart = 0;
let pinchScale = 1;
let dragOrigin: { x: number; y: number; tx: number; ty: number } | null = null;
let moved = false;
let lastTap = 0;
let clickTimer: ReturnType<typeof setTimeout> | null = null;

const current = computed(() => props.slides[index.value] ?? null);
const largeSrc = computed(() => zoomCloudinaryUrl(current.value?.src));

function resetZoom() {
  scale.value = 1;
  tx.value = 0;
  ty.value = 0;
}

function renderedSize() {
  const img = imgEl.value;
  const stage = stageEl.value;
  if (!img || !stage) return null;
  return {
    imageWidth: img.offsetWidth * scale.value,
    imageHeight: img.offsetHeight * scale.value,
    viewWidth: stage.clientWidth,
    viewHeight: stage.clientHeight,
  };
}

function applyClamp() {
  const box = renderedSize();
  if (!box) return;
  const next = clampPan(tx.value, ty.value, box.imageWidth, box.imageHeight, box.viewWidth, box.viewHeight);
  tx.value = next.tx;
  ty.value = next.ty;
}

function originFromClient(clientX: number, clientY: number) {
  const stage = stageEl.value?.getBoundingClientRect();
  if (!stage) return { originX: 0, originY: 0 };
  return {
    originX: clientX - stage.left - stage.width / 2,
    originY: clientY - stage.top - stage.height / 2,
  };
}

function setScaleAt(clientX: number, clientY: number, nextScale: number) {
  const origin = originFromClient(clientX, clientY);
  const next = zoomAtPoint({
    scale: scale.value,
    tx: tx.value,
    ty: ty.value,
    nextScale,
    originX: origin.originX,
    originY: origin.originY,
  });
  scale.value = next.scale;
  tx.value = next.tx;
  ty.value = next.ty;
  nextTick(applyClamp);
}

function toggleAt(clientX: number, clientY: number) {
  setScaleAt(clientX, clientY, toggleZoomScale(scale.value));
}

function go(delta: number) {
  if (props.slides.length < 2) return;
  index.value = stepViewerIndex(index.value, props.slides.length, delta);
  resetZoom();
}

function requestClose() {
  emit('close');
}

function onBackdrop(event: MouseEvent) {
  if (event.target !== event.currentTarget) return;
  if (!canCloseOnBackdrop(scale.value)) return;
  requestClose();
}

function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault();
    requestClose();
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault();
    go(-1);
  } else if (event.key === 'ArrowRight') {
    event.preventDefault();
    go(1);
  } else if (event.key === 'Tab') {
    trapFocus(event);
  }
}

function trapFocus(event: KeyboardEvent) {
  const root = rootEl.value;
  if (!root) return;
  const nodes = [...root.querySelectorAll<HTMLElement>('button, [href], input, [tabindex]:not([tabindex="-1"])')]
    .filter((node) => !node.hasAttribute('disabled'));
  if (!nodes.length) return;
  const first = nodes[0];
  const last = nodes[nodes.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function onWheel(event: WheelEvent) {
  event.preventDefault();
  const factor = event.deltaY < 0 ? 1.12 : 0.89;
  setScaleAt(event.clientX, event.clientY, clampZoom(scale.value * factor));
}

function onPointerDown(event: PointerEvent) {
  if ((event.target as HTMLElement).closest('button')) return;
  stageEl.value?.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  moved = false;
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    pinchStart = Math.hypot(a.x - b.x, a.y - b.y) || 1;
    pinchScale = scale.value;
    dragOrigin = null;
    return;
  }
  dragOrigin = { x: event.clientX, y: event.clientY, tx: tx.value, ty: ty.value };
}

function onPointerMove(event: PointerEvent) {
  if (!pointers.has(event.pointerId)) return;
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (pointers.size >= 2 && pinchStart > 0) {
    const [a, b] = [...pointers.values()];
    const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
    const midX = (a.x + b.x) / 2;
    const midY = (a.y + b.y) / 2;
    setScaleAt(midX, midY, clampZoom(pinchScale * (dist / pinchStart)));
    moved = true;
    return;
  }
  if (!dragOrigin || scale.value <= ZOOM_MIN + 0.01) return;
  const dx = event.clientX - dragOrigin.x;
  const dy = event.clientY - dragOrigin.y;
  if (Math.hypot(dx, dy) > 4) moved = true;
  tx.value = dragOrigin.tx + dx;
  ty.value = dragOrigin.ty + dy;
  applyClamp();
}

function onPointerUp(event: PointerEvent) {
  const start = dragOrigin;
  pointers.delete(event.pointerId);
  if (pointers.size < 2) pinchStart = 0;
  if (pointers.size === 0 && start && !moved) {
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (canSwipeNavigate(scale.value) && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
      go(dx < 0 ? 1 : -1);
    } else if (event.pointerType === 'mouse') {
      queueMouseToggle(event);
    } else {
      const now = Date.now();
      if (now - lastTap < 280) {
        toggleAt(event.clientX, event.clientY);
        lastTap = 0;
      } else {
        lastTap = now;
      }
    }
  }
  if (pointers.size === 0) dragOrigin = null;
}

function queueMouseToggle(event: PointerEvent) {
  if (clickTimer) {
    clearTimeout(clickTimer);
    clickTimer = null;
    toggleAt(event.clientX, event.clientY);
    return;
  }
  clickTimer = setTimeout(() => {
    clickTimer = null;
    toggleAt(event.clientX, event.clientY);
  }, 240);
}

function zoomBy(factor: number) {
  const stage = stageEl.value?.getBoundingClientRect();
  const x = stage ? stage.left + stage.width / 2 : 0;
  const y = stage ? stage.top + stage.height / 2 : 0;
  setScaleAt(x, y, clampZoom(scale.value * factor));
}

onMounted(() => {
  index.value = stepViewerIndex(props.startIndex, props.slides.length, 0);
  restoreFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  previousOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  window.addEventListener('keydown', onKey);
  nextTick(() => headerRef.value?.focusClose());
});

onBeforeUnmount(() => {
  document.body.style.overflow = previousOverflow;
  window.removeEventListener('keydown', onKey);
  restoreFocus?.focus();
});

watch(index, () => resetZoom());
</script>

<template>
  <Teleport to="body">
    <div
      ref="rootEl"
      class="watch-zoom"
      role="dialog"
      aria-modal="true"
      aria-label="Foto del reloj"
      @click="onBackdrop"
    >
      <UiModalHeader
        ref="headerRef"
        show-back
        show-close
        @back="requestClose"
        @close="requestClose"
      >
        <p class="watch-zoom__count">{{ index + 1 }} / {{ slides.length }}</p>
        <template #end>
          <div class="watch-zoom__tools">
            <button type="button" aria-label="Alejar" @click="zoomBy(0.8)">−</button>
            <button type="button" aria-label="Acercar" @click="zoomBy(1.25)">+</button>
            <button type="button" aria-label="Restablecer zoom" @click="resetZoom">1:1</button>
          </div>
        </template>
      </UiModalHeader>
      <div class="watch-zoom__body">
      <button
        v-if="slides.length > 1"
        type="button"
        class="watch-zoom__nav watch-zoom__nav--prev"
        aria-label="Foto anterior"
        @click="go(-1)"
      >
        ‹
      </button>
      <div
        ref="stageEl"
        class="watch-zoom__stage"
        @wheel.prevent="onWheel"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
      >
        <img
          v-if="current"
          ref="imgEl"
          :src="largeSrc"
          :alt="`${alt} — ${current.label}`"
          draggable="false"
          :style="{ transform: `translate(${tx}px, ${ty}px) scale(${scale})` }"
          @load="applyClamp"
        >
      </div>
      <button
        v-if="slides.length > 1"
        type="button"
        class="watch-zoom__nav watch-zoom__nav--next"
        aria-label="Foto siguiente"
        @click="go(1)"
      >
        ›
      </button>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.watch-zoom {
  position: fixed;
  inset: 0;
  z-index: 200000;
  display: flex;
  flex-direction: column;
  background: rgba(12, 10, 8, 0.94);
  color: #f3ead7;
  touch-action: none;
}

.watch-zoom__body {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: stretch;
}

.watch-zoom__count {
  margin: 0;
  font-size: 11px;
  letter-spacing: 0.14em;
}

.watch-zoom__tools {
  display: flex;
  gap: 8px;
}

.watch-zoom__tools button,
.watch-zoom__nav {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  height: 44px;
  border: 1px solid rgba(200, 169, 110, 0.45);
  border-radius: 2px;
  background: transparent;
  color: var(--white, #141414);
  font-size: 20px;
  cursor: pointer;
}

.watch-zoom__nav {
  background: rgba(20, 16, 12, 0.72);
  color: #e2c98a;
  border-radius: 999px;
}

.watch-zoom__nav {
  position: absolute;
  top: 50%;
  z-index: 2;
  transform: translateY(-50%);
}

.watch-zoom__nav--prev { left: 10px; }
.watch-zoom__nav--next { right: 10px; }

.watch-zoom__stage {
  position: relative;
  flex: 1;
  min-width: 0;
  margin: 12px 56px 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  cursor: grab;
}

.watch-zoom__stage img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  transform-origin: center center;
  user-select: none;
  -webkit-user-drag: none;
}

@media (max-width: 640px) {
  .watch-zoom__stage {
    margin: 8px 8px max(16px, env(safe-area-inset-bottom));
  }
}
</style>
