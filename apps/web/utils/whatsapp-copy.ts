import { buildWaMeLink, parseWhatsAppUrl } from './whatsapp-open';

export const WHATSAPP_BUTTON_LABEL = 'WhatsApp: pedidos, pagos y garantías';

export const WHATSAPP_FLOAT_SHORT = 'Solo pedidos, pagos y garantías';

export const WHATSAPP_BUBBLE_TITLE = 'Estamos para servirle';

export const WHATSAPP_BUBBLE_BODY =
  'Todo lo que necesita saber de cada reloj está aquí en la página, y puede comprarlo directamente desde el carrito. Nuestro WhatsApp está dedicado a la confirmación de pedidos y pagos, y a garantías y reclamos.';

export const WHATSAPP_BUBBLE_CATALOG = 'Ver catálogo';

export const WHATSAPP_BUBBLE_WRITE = 'Escribir por WhatsApp';

export const WHATSAPP_NOTICE =
  'Nuestro WhatsApp es solo para confirmar pedidos, verificar pagos y atender reclamos o garantías. Las fotos, precios y disponibilidad de cada reloj están en el catálogo de la página. No enviamos fotos ni videos por WhatsApp.';

export const WHATSAPP_PRODUCT_NOTE =
  'Todas las fotos y la información del reloj están aquí. Por WhatsApp solo confirmamos pedidos y pagos.';

export const WHATSAPP_CHECKOUT_NOTE =
  'Te contactaremos (o escríbenos) por WhatsApp solo para confirmar tu pedido y verificar el pago.';

export const WHATSAPP_GENERIC_PREFILL =
  'Hola, quiero confirmar un pedido / pago o hacer un reclamo de garantía.';

export const WHATSAPP_WHOLESALE_BUTTON_LABEL = 'Escribir por pedidos mayoristas';

export const WHATSAPP_WHOLESALE_PREFILL = 'Hola LUXTIMEE, quiero hacer un pedido mayorista.';

export const WHATSAPP_FAQ_ITEM = {
  question: '¿Me pueden enviar fotos o videos por WhatsApp?',
  answer:
    'No. Todas las fotos de cada reloj están en el catálogo de la página. Nuestro WhatsApp es solo para confirmar pedidos, verificar pagos y reclamos o garantías.',
};

export function orderConfirmPrefill(orderId?: string | null) {
  const id = orderId?.trim();
  return id
    ? `Hola, quiero confirmar mi pedido #${id} y el pago.`
    : 'Hola, quiero confirmar mi pedido y el pago.';
}

/** Antepone la confirmación del pedido sin quitar los datos que ya trae el enlace. */
export function withOrderConfirmLead(url: string, orderId?: string | null) {
  const data = parseWhatsAppUrl(url);
  if (!data) return url;
  const lead = orderConfirmPrefill(orderId);
  const rest = data.text.trim();
  if (!rest) return buildWaMeLink(data.phone, lead);
  if (rest.startsWith(lead)) return buildWaMeLink(data.phone, rest);
  return buildWaMeLink(data.phone, `${lead}\n\n${rest}`);
}
