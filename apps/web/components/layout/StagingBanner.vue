<template>
  <div v-if="visible" class="staging-banner" role="status">
    PRUEBAS / STAGING — esto no es la tienda real
  </div>
</template>

<script setup lang="ts">
const config = useRuntimeConfig();
const visible = computed(() => config.public.appEnv === 'staging');
</script>

<style scoped>
.staging-banner {
  position: sticky;
  top: 0;
  z-index: 80;
  background: #9a3412;
  color: #fff;
  text-align: center;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.08em;
  padding: 8px 12px;
}
</style>
