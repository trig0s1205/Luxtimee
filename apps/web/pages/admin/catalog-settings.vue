<script setup lang="ts">
import type { BrandDto, CategoryDto, MechanismDto } from '@luxtime/shared';
import { extractApiErrorMessage } from '~/utils/api-error';

useHead({ title: 'Catálogo: Tipos de producto, marcas y clases — LUXTIMEE Admin' });
definePageMeta({ middleware: ['admin'], keepalive: true });

const api = useApi();
const toast = useToast();
const { confirm } = useConfirm();
const catalogStore = useAdminCatalogStore();

const activeTab = ref<'types' | 'brands' | 'categories' | 'mechanisms'>('types');
const brandName = ref('');
const categoryName = ref('');
const mechanismName = ref('');
const typeName = ref('');
const typeIsWatch = ref(false);
const typePackaging = ref('0');
const typeLocal = ref(true);
const typeWeb = ref(true);
const savingType = ref(false);
type ProductTypeRow = {
  id: string;
  name: string;
  isWatch: boolean;
  packagingCostCop: number;
  applyPackagingLocal: boolean;
  applyPackagingWeb: boolean;
};
const productTypes = ref<ProductTypeRow[]>([]);

async function loadTypes() {
  productTypes.value = await api.get<ProductTypeRow[]>('/product-types').catch(() => []);
}

async function createType() {
  const name = typeName.value.trim();
  if (!name) return;
  savingType.value = true;
  try {
    await api.post('/product-types', {
      name,
      isWatch: typeIsWatch.value,
      packagingCostCop: Number(typePackaging.value) || 0,
      applyPackagingLocal: typeLocal.value,
      applyPackagingWeb: typeWeb.value,
    });
    typeName.value = '';
    await loadTypes();
    toast.success('Tipo creado');
  } catch (err: unknown) {
    toast.error(extractApiErrorMessage(err, 'No se pudo crear el tipo'));
  } finally {
    savingType.value = false;
  }
}

async function removeType(type: ProductTypeRow) {
  const ok = await confirm({ title: `¿Desactivar "${type.name}"?`, destructive: true, confirmLabel: 'Desactivar' });
  if (!ok) return;
  try {
    await api.del(`/product-types/${type.id}`);
    await loadTypes();
    toast.success('Tipo desactivado');
  } catch (err: unknown) {
    toast.error(extractApiErrorMessage(err, 'No se pudo desactivar el tipo'));
  }
}

onMounted(() => { void loadTypes(); });
const savingBrand = ref(false);
const savingCategory = ref(false);
const savingMechanism = ref(false);

const brands = computed(() => catalogStore.brands);
const categories = computed(() => catalogStore.categories);
const mechanisms = computed(() => catalogStore.mechanisms);
const brandsPending = computed(() => catalogStore.loadingBrands);
const categoriesPending = computed(() => catalogStore.loadingCategories);
const mechanismsPending = computed(() => catalogStore.loadingMechanisms);

catalogStore.ensureAll({
  brands: () => api.get<BrandDto[]>('/brands').catch(() => []),
  categories: () => api.get<CategoryDto[]>('/categories').catch(() => []),
  mechanisms: () => api.get<MechanismDto[]>('/mechanisms').catch(() => []),
});

async function createBrand() {
  const name = brandName.value.trim();
  if (!name) {
    toast.warning('Escribe el nombre de la marca.');
    return;
  }
  savingBrand.value = true;
  try {
    const created = await api.post<BrandDto>('/brands', { name });
    brandName.value = '';
    catalogStore.addBrand(created);
    toast.success('Marca creada correctamente');
  } catch (err: unknown) {
    toast.error(extractApiErrorMessage(err, 'No se pudo crear la marca'));
  } finally {
    savingBrand.value = false;
  }
}

async function deleteBrand(brand: BrandDto) {
  const ok = await confirm({
    title: `¿Eliminar la marca "${brand.name}"?`,
    destructive: true,
    confirmLabel: 'Eliminar',
  });
  if (!ok) return;
  try {
    await api.del(`/brands/${brand.id}`);
    catalogStore.removeBrand(brand.id);
    toast.success('Marca eliminada');
  } catch (err: unknown) {
    toast.error(extractApiErrorMessage(err, 'No se pudo eliminar la marca'));
  }
}

async function createCategory() {
  const name = categoryName.value.trim();
  if (!name) {
    toast.warning('Escribe el nombre de la clase.');
    return;
  }
  savingCategory.value = true;
  try {
    const created = await api.post<CategoryDto>('/categories', { name });
    categoryName.value = '';
    catalogStore.addCategory(created);
    toast.success('Clase creada correctamente');
  } catch (err: unknown) {
    toast.error(extractApiErrorMessage(err, 'No se pudo crear la clase'));
  } finally {
    savingCategory.value = false;
  }
}

async function deleteCategory(category: CategoryDto) {
  const ok = await confirm({
    title: `¿Eliminar la clase "${category.name}"?`,
    destructive: true,
    confirmLabel: 'Eliminar',
  });
  if (!ok) return;
  try {
    await api.del(`/categories/${category.id}`);
    catalogStore.removeCategory(category.id);
    toast.success('Clase eliminada');
  } catch (err: unknown) {
    toast.error(extractApiErrorMessage(err, 'No se pudo eliminar la clase'));
  }
}

async function createMechanism() {
  const name = mechanismName.value.trim();
  if (!name) {
    toast.warning('Escribe el nombre del mecanismo.');
    return;
  }
  savingMechanism.value = true;
  try {
    const created = await api.post<MechanismDto>('/mechanisms', { name });
    mechanismName.value = '';
    catalogStore.addMechanism(created);
    toast.success('Mecanismo creado correctamente');
  } catch (err: unknown) {
    toast.error(extractApiErrorMessage(err, 'No se pudo crear el mecanismo'));
  } finally {
    savingMechanism.value = false;
  }
}

async function deleteMechanism(mechanism: MechanismDto) {
  const ok = await confirm({
    title: `¿Eliminar el mecanismo "${mechanism.name}"?`,
    destructive: true,
    confirmLabel: 'Eliminar',
  });
  if (!ok) return;
  try {
    await api.del(`/mechanisms/${mechanism.id}`);
    catalogStore.removeMechanism(mechanism.id);
    toast.success('Mecanismo eliminado');
  } catch (err: unknown) {
    toast.error(extractApiErrorMessage(err, 'No se pudo eliminar el mecanismo'));
  }
}
</script>

<template>
  <div class="catalog-settings">
    <UiSectionHeader label="Catálogo" title="Catálogo: Tipos de producto, marcas y clases" />

    <div class="catalog-settings-tabs">
      <button
        type="button"
        class="catalog-settings-tab"
        :class="{ active: activeTab === 'types' }"
        @click="activeTab = 'types'"
      >
        Tipos de producto
      </button>
      <button
        type="button"
        class="catalog-settings-tab"
        :class="{ active: activeTab === 'brands' }"
        @click="activeTab = 'brands'"
      >
        Marcas
      </button>
      <button
        type="button"
        class="catalog-settings-tab"
        :class="{ active: activeTab === 'categories' }"
        @click="activeTab = 'categories'"
      >
        Clases / Estilos
      </button>
      <button
        type="button"
        class="catalog-settings-tab"
        :class="{ active: activeTab === 'mechanisms' }"
        @click="activeTab = 'mechanisms'"
      >
        Mecanismos
      </button>
    </div>

    <section v-show="activeTab === 'types'" class="catalog-settings-panel">
      <form class="catalog-settings-form" @submit.prevent="createType">
        <UiLuxInput v-model="typeName" placeholder="Nuevo tipo (ej. Gorra)" />
        <label><input v-model="typeIsWatch" type="checkbox"> Lleva campos de reloj</label>
        <UiLuxInput v-model="typePackaging" type="number" placeholder="Costo empaque/kit COP" />
        <label><input v-model="typeLocal" type="checkbox"> Aplica en local</label>
        <label><input v-model="typeWeb" type="checkbox"> Aplica en web</label>
        <UiLuxButton type="submit" :disabled="savingType">{{ savingType ? 'Guardando...' : 'Agregar tipo' }}</UiLuxButton>
      </form>
      <div class="admin-catalog-table-wrap">
        <table class="admin-catalog-table">
          <tbody>
            <tr v-for="type in productTypes" :key="type.id">
              <td>{{ type.name }}</td>
              <td>{{ type.isWatch ? 'Reloj' : 'Otro' }}</td>
              <td>{{ type.packagingCostCop }}</td>
              <td>
                <button type="button" class="admin-link-btn" @click="removeType(type)">Desactivar</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section v-show="activeTab === 'brands'" class="catalog-settings-panel">
      <form class="catalog-settings-form" @submit.prevent="createBrand">
        <UiLuxInput v-model="brandName" placeholder="Nueva marca (ej. Patek Philippe)" />
        <UiLuxButton type="submit" :disabled="savingBrand">
          {{ savingBrand ? 'Guardando...' : 'Agregar marca' }}
        </UiLuxButton>
      </form>

      <div class="admin-catalog-table-wrap">
        <table class="admin-catalog-table">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Slug</th>
              <th class="admin-catalog-table-actions">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="brandsPending">
              <td colspan="3" class="admin-catalog-table-empty">Cargando marcas...</td>
            </tr>
            <tr v-else-if="!brands?.length">
              <td colspan="3" class="admin-catalog-table-empty">No hay marcas registradas.</td>
            </tr>
            <tr v-for="brand in brands" :key="brand.id" class="admin-catalog-table-row">
              <td><strong>{{ brand.name }}</strong></td>
              <td><span class="admin-catalog-table-slug">{{ brand.slug }}</span></td>
              <td class="admin-catalog-table-actions">
                <button type="button" class="admin-catalog-action-btn admin-catalog-action-btn--danger" title="Eliminar" aria-label="Eliminar marca" @click="deleteBrand(brand)">×</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section v-show="activeTab === 'categories'" class="catalog-settings-panel">
      <form class="catalog-settings-form" @submit.prevent="createCategory">
        <UiLuxInput v-model="categoryName" placeholder="Nueva clase (ej. Deportivo)" />
        <UiLuxButton type="submit" :disabled="savingCategory">
          {{ savingCategory ? 'Guardando...' : 'Agregar clase' }}
        </UiLuxButton>
      </form>

      <div class="admin-catalog-table-wrap">
        <table class="admin-catalog-table">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Slug</th>
              <th class="admin-catalog-table-actions">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="categoriesPending">
              <td colspan="3" class="admin-catalog-table-empty">Cargando clases...</td>
            </tr>
            <tr v-else-if="!categories?.length">
              <td colspan="3" class="admin-catalog-table-empty">No hay clases registradas.</td>
            </tr>
            <tr v-for="category in categories" :key="category.id" class="admin-catalog-table-row">
              <td><strong>{{ category.name }}</strong></td>
              <td><span class="admin-catalog-table-slug">{{ category.slug }}</span></td>
              <td class="admin-catalog-table-actions">
                <button type="button" class="admin-catalog-action-btn admin-catalog-action-btn--danger" title="Eliminar" aria-label="Eliminar clase" @click="deleteCategory(category)">×</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section v-show="activeTab === 'mechanisms'" class="catalog-settings-panel">
      <form class="catalog-settings-form" @submit.prevent="createMechanism">
        <UiLuxInput v-model="mechanismName" placeholder="Nuevo mecanismo (ej. Automático)" />
        <UiLuxButton type="submit" :disabled="savingMechanism">
          {{ savingMechanism ? 'Guardando...' : 'Agregar mecanismo' }}
        </UiLuxButton>
      </form>

      <div class="admin-catalog-table-wrap">
        <table class="admin-catalog-table">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Slug</th>
              <th class="admin-catalog-table-actions">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="mechanismsPending">
              <td colspan="3" class="admin-catalog-table-empty">Cargando mecanismos...</td>
            </tr>
            <tr v-else-if="!mechanisms?.length">
              <td colspan="3" class="admin-catalog-table-empty">No hay mecanismos registrados.</td>
            </tr>
            <tr v-for="mechanism in mechanisms" :key="mechanism.id" class="admin-catalog-table-row">
              <td><strong>{{ mechanism.name }}</strong></td>
              <td><span class="admin-catalog-table-slug">{{ mechanism.slug }}</span></td>
              <td class="admin-catalog-table-actions">
                <button type="button" class="admin-catalog-action-btn admin-catalog-action-btn--danger" title="Eliminar" aria-label="Eliminar mecanismo" @click="deleteMechanism(mechanism)">×</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<style scoped>
.catalog-settings {
  max-width: 960px;
}

.catalog-settings-tabs {
  display: flex;
  gap: 0;
  margin: 24px 0 20px;
  border-bottom: 1px solid rgba(200, 169, 110, 0.15);
}

.catalog-settings-tab {
  padding: 12px 20px;
  background: transparent;
  border: none;
  border-bottom: 2px solid transparent;
  font-family: var(--lux-font-body);
  font-size: 11px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--lux-white-dim);
  cursor: pointer;
}

.catalog-settings-tab.active {
  color: var(--lux-gold);
  border-bottom-color: var(--lux-gold);
}

.catalog-settings-panel {
  animation: fadeIn 0.2s ease;
}

.catalog-settings-form {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 12px;
  margin-bottom: 20px;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (max-width: 700px) {
  .catalog-settings-tabs {
    flex-wrap: wrap;
  }

  .catalog-settings-tab {
    padding: 10px 12px;
  }

  .catalog-settings-form {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>



