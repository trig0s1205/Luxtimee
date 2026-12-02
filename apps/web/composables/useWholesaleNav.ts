export function useWholesaleNav() {
  const route = useRoute();

  const isWholesaleCatalogArea = computed(() =>
    /^\/mayoristas\/[^/]+\/(catalogo|carrito|checkout)(\/|$)/.test(route.path),
  );

  const isWholesaleLanding = computed(() => {
    const path = route.path;
    return path === '/mayoristas' || path.startsWith('/mayoristas/acceso');
  });

  const showWholesaleNavCart = computed(() => isWholesaleCatalogArea.value);

  return {
    isWholesaleCatalogArea,
    isWholesaleLanding,
    showWholesaleNavCart,
  };
}
