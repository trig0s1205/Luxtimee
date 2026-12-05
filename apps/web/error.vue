<script setup lang="ts">
import type { NuxtError } from '#app';

const props = defineProps<{ error: NuxtError }>();

const is404 = computed(() => props.error.statusCode === 404);
const code = computed(() => props.error.statusCode || 500);

useHead({
  title: is404.value ? 'Página no encontrada — LUXTIMEE' : `Error ${code.value} — LUXTIMEE`,
  htmlAttrs: { lang: 'es-CO' },
});

useSeoMeta({
  description: is404.value
    ? 'Esta página llegó tarde. El catálogo de LUXTIMEE sigue a tiempo.'
    : 'Ocurrió un error inesperado en LUXTIMEE.',
  robots: 'noindex, nofollow',
});

function goHome() {
  clearError({ redirect: '/' });
}

function goCatalog() {
  clearError({ redirect: '/catalogo' });
}
</script>

<template>
  <NuxtLayout name="default">
    <section class="error-page">
      <div class="error-stage">
        <div class="error-art" aria-hidden="true">
          <svg viewBox="0 0 260 340" xmlns="http://www.w3.org/2000/svg">
            <g class="art-sway">
              <path
                d="M108 78c-6-28 8-46 28-46"
                fill="none"
                stroke="currentColor"
                stroke-width="3.2"
                stroke-linecap="round"
              />
              <ellipse cx="86" cy="58" rx="22" ry="16" fill="#E8833A" stroke="currentColor" stroke-width="2.4" />
              <ellipse cx="174" cy="58" rx="22" ry="16" fill="#E8833A" stroke="currentColor" stroke-width="2.4" />
              <circle cx="130" cy="36" r="5" fill="#F7F1E6" stroke="currentColor" stroke-width="2" />
              <path
                d="M112 248c-2 36-6 52-14 62M148 248c2 36 8 52 16 62"
                fill="none"
                stroke="currentColor"
                stroke-width="3.2"
                stroke-linecap="round"
              />
              <ellipse cx="90" cy="316" rx="18" ry="9" fill="#F7F1E6" stroke="currentColor" stroke-width="2.2" />
              <ellipse cx="172" cy="316" rx="18" ry="9" fill="#F7F1E6" stroke="currentColor" stroke-width="2.2" />
              <path
                d="M58 168c-28-6-42 18-36 40"
                fill="none"
                stroke="currentColor"
                stroke-width="3.2"
                stroke-linecap="round"
              />
              <ellipse cx="28" cy="214" rx="13" ry="11" fill="#F7F1E6" stroke="currentColor" stroke-width="2.2" transform="rotate(-18 28 214)" />
              <g class="art-wave">
                <path
                  d="M202 150c28-8 46-36 34-58"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="3.2"
                  stroke-linecap="round"
                />
                <ellipse cx="228" cy="84" rx="13" ry="11" fill="#F7F1E6" stroke="currentColor" stroke-width="2.2" transform="rotate(24 228 84)" />
              </g>
              <circle cx="130" cy="158" r="86" fill="#E8833A" stroke="currentColor" stroke-width="2.6" />
              <circle cx="130" cy="158" r="68" fill="#F7F1E6" stroke="currentColor" stroke-width="2.2" />
              <path d="M112 112c6-10 14-12 20-4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" />
              <path d="M148 108c6-8 16-8 22 2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" />
              <ellipse cx="112" cy="138" rx="13" ry="15" fill="#fff" stroke="currentColor" stroke-width="2.2" />
              <ellipse cx="158" cy="136" rx="13" ry="15" fill="#fff" stroke="currentColor" stroke-width="2.2" />
              <circle cx="116" cy="140" r="5.5" fill="currentColor" />
              <circle cx="162" cy="138" r="5.5" fill="currentColor" />
              <circle cx="118" cy="138" r="1.6" fill="#F7F1E6" />
              <circle cx="164" cy="136" r="1.6" fill="#F7F1E6" />
              <path d="M112 176c10 12 28 14 42 2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" />
              <g class="art-hands">
                <path d="M130 198V176" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" />
                <path d="M130 198l16 10" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
                <circle cx="130" cy="198" r="3" fill="currentColor" />
              </g>
            </g>
          </svg>
        </div>

        <div class="error-copy">
          <p class="error-kicker">{{ is404 ? 'Se nos fue el tiempo' : 'Algo se nos descuadró' }}</p>
          <h1 class="error-code">Error {{ code }}</h1>
          <p class="error-lead">
            {{
              is404
                ? 'Esta página llegó tarde a la cita. Pero los relojes sí están a tiempo.'
                : 'Estamos ajustando la maquinaria, intente de nuevo en un momento.'
            }}
          </p>
        </div>
      </div>

      <div class="error-actions">
        <button type="button" class="btn-ghost error-home" @click="goHome">
          Volver al inicio
        </button>
        <button type="button" class="error-catalog" @click="goCatalog">
          Ver catálogo
        </button>
      </div>
    </section>
  </NuxtLayout>
</template>

<style scoped>
.error-page {
  min-height: calc(100vh - 220px);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 56px;
  padding: 48px 28px 88px;
  color: var(--white);
  background: transparent;
}

.error-stage {
  width: min(980px, 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 72px;
}

.error-art {
  flex: 0 0 auto;
  height: 320px;
  color: var(--white);
}

.error-art svg {
  height: 100%;
  width: auto;
  display: block;
}

.error-copy {
  max-width: 420px;
}

.error-kicker {
  font-family: var(--font-body);
  font-size: 11px;
  font-weight: 400;
  letter-spacing: 0.32em;
  text-transform: uppercase;
  color: var(--white-dim);
  margin-bottom: 18px;
}

.error-code {
  font-family: var(--font-display);
  font-size: clamp(42px, 6vw, 76px);
  font-weight: 300;
  letter-spacing: 0.04em;
  line-height: 1;
  white-space: nowrap;
  text-transform: uppercase;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 12px;
  color: var(--white);
}

.error-lead {
  margin-top: 28px;
  font-family: var(--font-body);
  font-size: 14px;
  font-weight: 300;
  line-height: 1.8;
  letter-spacing: 0.02em;
  color: var(--white-dim);
  max-width: 36ch;
}

.error-actions {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
}

.error-home {
  background: transparent;
}

.error-catalog {
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  font-family: var(--font-body);
  font-size: 12px;
  font-weight: 400;
  letter-spacing: 0.08em;
  color: var(--white-muted);
  text-decoration: underline;
  text-underline-offset: 4px;
}

.error-catalog:hover {
  color: var(--white);
}

.art-sway {
  transform-origin: 130px 250px;
}

.art-hands {
  transform-origin: 130px 198px;
}

.art-wave {
  transform-origin: 202px 150px;
}

@media (prefers-reduced-motion: no-preference) {
  .art-sway {
    animation: error-swing 4.8s ease-in-out infinite;
  }

  .art-hands {
    animation: error-hands 22s linear infinite;
  }

  .art-wave {
    animation: error-wave 3.2s ease-in-out infinite;
  }
}

@keyframes error-swing {
  0%,
  100% {
    transform: rotate(-2deg);
  }
  50% {
    transform: rotate(2deg);
  }
}

@keyframes error-wave {
  0%,
  100% {
    transform: rotate(0deg);
  }
  50% {
    transform: rotate(-8deg);
  }
}

@keyframes error-hands {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 800px) {
  .error-page {
    gap: 40px;
    padding: 24px 20px 64px;
    text-align: center;
  }

  .error-stage {
    flex-direction: column;
    gap: 28px;
  }

  .error-art {
    height: 220px;
    width: auto;
  }

  .error-copy,
  .error-lead {
    max-width: 34ch;
  }

  .error-kicker {
    letter-spacing: 0.22em;
  }
}
</style>
