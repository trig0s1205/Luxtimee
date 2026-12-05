export type CartDrawerChannel = 'retail' | 'wholesale';

export function useCartDrawer() {
  const open = useState('cart-drawer-open', () => false);
  const channel = useState<CartDrawerChannel>('cart-drawer-channel', () => 'retail');

  function openCart(nextChannel?: CartDrawerChannel) {
    if (nextChannel) channel.value = nextChannel;
    open.value = true;
  }

  function closeCart() {
    open.value = false;
  }

  return { open, channel, openCart, closeCart };
}
