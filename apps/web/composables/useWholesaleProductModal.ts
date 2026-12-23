export function useWholesaleProductModal() {
  const open = useState('wholesale-product-modal-open', () => false);
  const slug = useState<string | null>('wholesale-product-modal-slug', () => null);

  function openProduct(productSlug: string) {
    slug.value = productSlug;
    open.value = true;
  }

  function closeProduct() {
    open.value = false;
    slug.value = null;
  }

  return { open, slug, openProduct, closeProduct };
}
