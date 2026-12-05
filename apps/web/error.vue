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
          <svg viewBox="0 0 320 360" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
              class="art-branch"
              d="M18 46c42-18 78-14 112 2 28 13 52 14 86 4 22-6 40-18 62-28"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
            />
            <path
              d="M148 42c-6 10-8 18-6 28"
              stroke="currentColor"
              stroke-width="1.4"
              stroke-linecap="round"
            />
            <g class="art-swing">
              <path
                d="M146 68v28"
                stroke="currentColor"
                stroke-width="1.2"
                stroke-linecap="round"
              />
              <circle cx="146" cy="64" r="2.2" stroke="currentColor" stroke-width="1.2" />
              <circle cx="160" cy="148" r="62" stroke="currentColor" stroke-width="1.6" />
              <circle cx="160" cy="148" r="50" stroke="currentColor" stroke-width="1" />
              <path
                d="M118 188c8 10 18 22 22 40M160 210c2 16 6 28 4 42M198 186c-4 14-2 26 6 40"
                stroke="currentColor"
                stroke-width="1.4"
                stroke-linecap="round"
              />
              <path
                d="M112 214c14 6 22 18 20 32M206 210c-10 8-12 20-6 34"
                stroke="currentColor"
                stroke-width="1.2"
                stroke-linecap="round"
                opacity="0.7"
              />
              <path
                class="art-dizzy"
                d="M138 136c2-6 8-6 10 0s8 6 10 0M172 136c2-6 8-6 10 0s8 6 10 0"
                stroke="currentColor"
                stroke-width="1.3"
                stroke-linecap="round"
              />
              <path
                d="M142 168c8 6 20 6 36-2"
                stroke="currentColor"
                stroke-width="1.3"
                stroke-linecap="round"
              />
              <g class="art-hands">
                <path
                  d="M160 148c18-22 8-36-6-28"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                />
                <path
                  d="M160 148c-6 24 10 30 22 16"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                />
                <circle cx="160" cy="148" r="2" fill="currentColor" />
              </g>
              <path d="M128 118h8M184 118h8M160 100v8" stroke="currentColor" stroke-width="1" stroke-linecap="round" opacity="0.55" />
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
  flex: 0 0 280px;
  color: var(--white);
}

.error-art svg {
  width: 100%;
  height: auto;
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

.art-swing {
  transform-origin: 146px 64px;
}

.art-hands {
  transform-origin: 160px 148px;
}

@media (prefers-reduced-motion: no-preference) {
  .art-swing {
    animation: error-swing 5.5s ease-in-out infinite;
  }

  .art-hands {
    animation: error-hands 22s linear infinite;
  }
}

@keyframes error-swing {
  0%,
  100% {
    transform: rotate(-2.5deg);
  }
  50% {
    transform: rotate(2.5deg);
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
    flex-basis: auto;
    width: min(240px, 70vw);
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
