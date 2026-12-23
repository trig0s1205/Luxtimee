<script setup lang="ts">
import { optimizeCloudinaryImageUrl } from '~/utils/media-url';

type GallerySlide = {
  key: string;
  src: string;
  label: string;
};

const props = withDefaults(defineProps<{
  frontUrl?: string | null;
  backUrl?: string | null;
  alt: string;
  fluid?: boolean;
}>(), {
  fluid: false,
});

const activeIndex = ref(0);
const viewerOpen = ref(false);
const zoomTrigger = ref<HTMLButtonElement | null>(null);
const trackEl = ref<HTMLElement | null>(null);
let scrollRaf = 0;
let ignoreScroll = false;
let pointerStartX = 0;
let pointerStartScroll = 0;
let dragged = false;
let dragging = false;

const WatchImageViewer = defineAsyncComponent(() => import('~/components/catalog/WatchImageViewer.vue'));

const slides = computed<GallerySlide[]>(() => {
  const items: GallerySlide[] = [];
  if (props.frontUrl) items.push({ key: 'front', src: props.frontUrl, label: 'Frontal' });
  if (props.backUrl) items.push({ key: 'back', src: props.backUrl, label: 'Trasera' });
  return items;
});

watch(slides, (next) => {
  if (activeIndex.value >= next.length) activeIndex.value = 0;
  nextTick(() => goTo(activeIndex.value, false));
});

function displaySrc(src: string) {
  return optimizeCloudinaryImageUrl(src, 800) || src;
}

function goTo(index: number, smooth = true) {
  if (!slides.value.length) return;
  const next = (index + slides.value.length) % slides.value.length;
  activeIndex.value = next;
  const track = trackEl.value;
  if (!track) return;
  ignoreScroll = true;
  track.scrollTo({
    left: next * track.clientWidth,
    behavior: smooth ? 'smooth' : 'auto',
  });
  window.setTimeout(() => {
    ignoreScroll = false;
  }, smooth ? 320 : 40);
}

function prev() {
  goTo(activeIndex.value - 1);
}

function next() {
  goTo(activeIndex.value + 1);
}

function onScroll() {
  if (ignoreScroll) return;
  if (scrollRaf) cancelAnimationFrame(scrollRaf);
  scrollRaf = requestAnimationFrame(() => {
    const track = trackEl.value;
    if (!track || !track.clientWidth) return;
    const nextIndex = Math.round(track.scrollLeft / track.clientWidth);
    if (nextIndex !== activeIndex.value && nextIndex >= 0 && nextIndex < slides.value.length) {
      activeIndex.value = nextIndex;
    }
  });
}

function onPointerDown(e: PointerEvent) {
  const track = trackEl.value;
  if (!track) return;
  dragging = true;
  dragged = false;
  pointerStartX = e.clientX;
  pointerStartScroll = track.scrollLeft;
}

function onPointerMove(e: PointerEvent) {
  if (!dragging) return;
  const track = trackEl.value;
  if (!track) return;
  const delta = e.clientX - pointerStartX;
  if (Math.abs(delta) > 8) dragged = true;
  if (e.pointerType === 'mouse' && dragged) {
    track.scrollLeft = pointerStartScroll - delta;
  }
}

function onPointerUp() {
  dragging = false;
}

function openViewer() {
  if (dragged) {
    dragged = false;
    return;
  }
  viewerOpen.value = true;
}

function closeViewer() {
  viewerOpen.value = false;
  nextTick(() => zoomTrigger.value?.focus());
}

onMounted(() => {
  nextTick(() => goTo(0, false));
});

onUnmounted(() => {
  if (scrollRaf) cancelAnimationFrame(scrollRaf);
});
</script>

<template>
  <div v-if="slides.length" class="product-gallery" :class="{ 'product-gallery--fluid': fluid }">
    <div class="product-gallery__stage">
      <button
        v-if="slides.length > 1"
        type="button"
        class="product-gallery__arrow product-gallery__arrow--prev"
        aria-label="Anterior"
        @click="prev"
      >
        ‹
      </button>
      <button
        v-if="slides.length > 1"
        type="button"
        class="product-gallery__arrow product-gallery__arrow--next"
        aria-label="Siguiente"
        @click="next"
      >
        ›
      </button>

      <div
        ref="trackEl"
        class="product-gallery__track"
        @scroll.passive="onScroll"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
      >
        <button
          v-for="(slide, i) in slides"
          :key="slide.key"
          :ref="i === 0 ? 'zoomTrigger' : undefined"
          type="button"
          class="product-gallery__zoom"
          :aria-label="`Ampliar foto ${slide.label}`"
          @pointerdown="onPointerDown"
          @pointermove="onPointerMove"
          @pointerup="onPointerUp"
          @pointercancel="onPointerUp"
          @click="openViewer"
        >
          <img
            :src="displaySrc(slide.src)"
            :alt="alt"
            class="product-gallery__media"
            draggable="false"
          >
        </button>
      </div>
    </div>

    <div v-if="slides.length > 1" class="product-gallery__dots" role="tablist" aria-label="Galería del reloj">
      <button
        v-for="(slide, i) in slides"
        :key="slide.key"
        type="button"
        class="product-gallery__dot"
        :class="{ 'product-gallery__dot--active': i === activeIndex }"
        :aria-label="slide.label"
        :aria-selected="i === activeIndex"
        role="tab"
        @click="goTo(i)"
      />
    </div>

    <div v-if="slides.length > 1" class="product-gallery__tabs">
      <button
        v-for="(slide, i) in slides"
        :key="`${slide.key}-tab`"
        type="button"
        class="product-gallery__tab"
        :class="{ 'product-gallery__tab--active': i === activeIndex }"
        @click="goTo(i)"
      >
        {{ slide.label }}
      </button>
    </div>

    <WatchImageViewer
      v-if="viewerOpen && slides.length"
      :slides="slides"
      :start-index="activeIndex"
      :alt="alt"
      @close="closeViewer"
    />
  </div>
</template>

<style scoped>
.product-gallery {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  max-width: 358px;
  margin: 0 auto;
}

.product-gallery--fluid {
  max-width: none;
}

.product-gallery__stage {
  position: relative;
  aspect-ratio: 3 / 4;
  overflow: hidden;
  background: var(--black-2);
  border: var(--border-hairline);
}

.product-gallery__track {
  display: flex;
  width: 100%;
  height: 100%;
  overflow-x: auto;
  overflow-y: hidden;
  scroll-snap-type: x mandatory;
  scroll-behavior: smooth;
  -webkit-overflow-scrolling: touch;
  overscroll-behavior-x: contain;
  touch-action: pan-x;
  scrollbar-width: none;
}

.product-gallery__track::-webkit-scrollbar {
  display: none;
}

.product-gallery__zoom {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 100%;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  scroll-snap-align: start;
  scroll-snap-stop: always;
}

@media (min-width: 768px) {
  .product-gallery__zoom {
    cursor: zoom-in;
  }
}

.product-gallery__media {
  width: 100%;
  height: 100%;
  object-fit: contain;
  pointer-events: none;
  user-select: none;
}

.product-gallery__arrow {
  position: absolute;
  top: 50%;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  transform: translateY(-50%);
  border: 1px solid rgba(200, 169, 110, 0.25);
  background: rgba(10, 10, 10, 0.72);
  color: var(--gold);
  font-size: 22px;
  line-height: 1;
  cursor: pointer;
}

.product-gallery__arrow--prev {
  left: 8px;
}

.product-gallery__arrow--next {
  right: 8px;
}

.product-gallery__dots {
  display: flex;
  justify-content: center;
  gap: 8px;
}

.product-gallery__dot {
  width: 8px;
  height: 8px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: rgba(200, 169, 110, 0.25);
  cursor: pointer;
  transition: background 0.25s, transform 0.25s;
}

.product-gallery__dot--active {
  background: var(--gold);
  transform: scale(1.15);
}

.product-gallery__tabs {
  display: flex;
  gap: 8px;
}

.product-gallery__tab {
  flex: 1;
  min-height: 44px;
  padding: 12px 10px;
  background: rgba(200, 169, 110, 0.08);
  border: 1px solid rgba(200, 169, 110, 0.22);
  border-radius: 2px;
  font-family: var(--font-body);
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--white-dim);
  cursor: pointer;
  transition: color 0.25s, border-color 0.25s, background 0.25s;
}

.product-gallery__tab:hover {
  color: var(--white);
  background: rgba(200, 169, 110, 0.12);
  border-color: rgba(200, 169, 110, 0.35);
}

.product-gallery__tab--active {
  color: var(--gold);
  background: rgba(200, 169, 110, 0.18);
  border-color: rgba(200, 169, 110, 0.55);
  box-shadow: 0 0 0 1px rgba(200, 169, 110, 0.15);
}

@media (max-width: 767px) {
  .product-gallery__arrow {
    display: none;
  }

  .product-gallery__stage {
    aspect-ratio: 1 / 1;
  }
}
</style>
