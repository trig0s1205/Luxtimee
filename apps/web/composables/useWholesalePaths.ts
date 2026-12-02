import { wholesaleAreaPath, wholesaleTokenFromPath } from '~/utils/wholesale-route';

export function useWholesalePaths() {
  const route = useRoute();
  const token = computed(() => wholesaleTokenFromPath(route.path));
  const catalog = computed(() => (token.value ? wholesaleAreaPath(token.value, 'catalogo') : '/mayoristas'));
  const cart = computed(() => (token.value ? wholesaleAreaPath(token.value, 'carrito') : '/mayoristas'));
  const checkout = computed(() => (token.value ? wholesaleAreaPath(token.value, 'checkout') : '/mayoristas'));

  function product(slug: string) {
    return token.value ? wholesaleAreaPath(token.value, 'catalogo', slug) : '/mayoristas';
  }

  return { token, catalog, cart, checkout, product };
}
