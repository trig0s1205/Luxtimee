import type {
  FaqItem,
  HomepageConfigDto,
  HomepageCustomerProofImage,
  HomepageFaqConfig,
  HomepageHeroConfig,
  LandingAd,
} from '@luxtime/shared';
import {
  emptyHeroSlide,
  getActiveHeroSlides,
  HOMEPAGE_HERO_MAX_SLIDES,
  normalizeHeroSlides,
} from '@luxtime/shared';

export const DEFAULT_HOMEPAGE_CONFIG: HomepageConfigDto = {
  hero: {
    enabled: true,
    rotationIntervalSec: 8,
    slides: Array.from({ length: HOMEPAGE_HERO_MAX_SLIDES }, () => emptyHeroSlide()),
  },
  featured: {
    enabled: true,
    watchesEnabled: false,
    label: 'Catálogo',
    titleLead: 'Lo que está',
    titleEm: 'disponible hoy',
    intro: 'Cada referencia publicada tiene stock confirmado. Precio visible, envío nacional y entrega local en horario acordado.',
    ctaText: 'Explorar catálogo',
    ctaLink: '/catalogo',
  },
  founder: {
    enabled: true,
    badge: 'Desde Santander',
    title: 'Vendemos relojes,',
    titleEm: 'no promesas.',
    quote: '"Un buen reloj se nota en la muñeca y en el trato."',
    storyParagraphs: [
      'LUXTIMEE nació en Piedecuesta para vender relojes con fotos reales, precios claros y entrega sin vueltas. Sin catálogo inflado ni piezas fantasma.',
      'Compras por la web, confirmas por WhatsApp y recibes con el empaque y la garantía que ves en cada ficha. Así de simple.',
    ],
    signatureName: 'LUXTIMEE',
    signatureRole: 'Piedecuesta, Santander — Colombia',
    signatureImageUrl: '',
    carouselImages: ['', '', '', '', ''],
  },
  valueProps: {
    enabled: false,
    label: 'Por qué elegirnos',
    title: 'La diferencia LUXTIMEE',
    items: [],
  },
  customerProof: {
    enabled: true,
    label: 'Entregas reales',
    title: 'Clientes que ya',
    titleEm: 'recibieron su pieza',
    subtitle: 'Fotos de entregas locales y envíos nacionales. Sin renders ni stock de banco de imágenes.',
    images: [],
  },
  faq: {
    enabled: true,
    label: 'Preguntas frecuentes',
    title: 'Resolvemos',
    titleEm: 'tus dudas',
    items: [
      {
        question: '¿Cómo compro un reloj en LUXTIMEE?',
        answer: 'Eliges el modelo en el catálogo, lo agregas al carrito y completas el checkout. Por WhatsApp solo confirmamos el pedido y el pago antes de despachar.',
      },
      {
        question: '¿Hacen envíos a todo Colombia?',
        answer: 'Sí. Enviamos a nivel nacional con transportadora. En Piedecuesta y área metropolitana de Bucaramanga también ofrecemos entrega local coordinada.',
      },
      {
        question: '¿Cuánto tarda en llegar mi pedido?',
        answer: 'Los tiempos dependen de tu ciudad. Te confirmamos la fecha estimada al cerrar la compra. Los envíos nacionales suelen tardar entre 2 y 5 días hábiles.',
      },
      {
        question: '¿Qué métodos de pago aceptan?',
        answer: 'Transferencia bancaria, Nequi, Daviplata y otros medios acordados por WhatsApp. El pago se confirma antes del despacho.',
      },
      {
        question: '¿Los relojes tienen garantía?',
        answer: 'Cada pieza incluye garantía según la ficha del modelo. Cubre defectos de fabricación; el plazo se indica en la descripción del reloj.',
      },
      {
        question: '¿Puedo ver el reloj antes de comprarlo?',
        answer: 'Publicamos fotos reales de cada referencia. Si estás en Santander, podemos coordinar una cita para ver la pieza.',
      },
      {
        question: '¿Me pueden enviar fotos o videos por WhatsApp?',
        answer: 'No. Todas las fotos de cada reloj están en el catálogo de la página. Nuestro WhatsApp es solo para confirmar pedidos, verificar pagos y reclamos o garantías.',
      },
    ],
  },
  contact: {
    enabled: true,
    label: 'WhatsApp',
    title: 'Pedidos, pagos',
    titleEm: 'y garantías.',
    body: 'Nuestro WhatsApp es solo para confirmar pedidos, verificar pagos y atender reclamos o garantías. Las fotos, precios y disponibilidad de cada reloj están en el catálogo de la página. No enviamos fotos ni videos por WhatsApp.',
    ctaText: 'WhatsApp: pedidos, pagos y garantías',
    whatsappMessage: 'Hola, quiero confirmar un pedido / pago o hacer un reclamo de garantía.',
  },
  branding: {
    navLogoUrl: '',
  },
  landingAds: [
    { enabled: false, type: 'spotlight', eyebrow: '', title: '', body: '', imageUrl: '', ctaText: 'Ver catálogo', ctaLink: '/catalogo' },
    { enabled: false, type: 'editorial', eyebrow: '', title: '', body: '', imageUrl: '', ctaText: 'Ver catálogo', ctaLink: '/catalogo' },
    { enabled: false, type: 'story',     eyebrow: '', title: '', body: '', imageUrl: '', ctaText: 'Ver catálogo', ctaLink: '/catalogo' },
  ],
};

export function isFounderCarouselComplete(images?: Array<string | null | undefined>) {
  return (images ?? []).filter((url) => typeof url === 'string' && url.trim()).length === 5;
}

export function shouldShowFounderSection(
  founder: Pick<HomepageConfigDto['founder'], 'enabled' | 'carouselImages'>,
) {
  return normalizeFounderEnabled(founder.enabled, founder.carouselImages);
}

export function normalizeFounderEnabled(
  enabled: boolean | undefined,
  carouselImages?: Array<string | null | undefined>,
) {
  if (!isFounderCarouselComplete(carouselImages)) return false;
  return true;
}

export function normalizeCustomerProofImages(raw: unknown): HomepageCustomerProofImage[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item): HomepageCustomerProofImage | null => {
      if (typeof item === 'string') {
        const url = item.trim().replace(/^["']|["']$/g, '');
        return url ? { url } : null;
      }
      if (item && typeof item === 'object' && 'url' in item) {
        const url = String((item as { url: unknown }).url ?? '').trim().replace(/^["']|["']$/g, '');
        const captionRaw = (item as { caption?: unknown }).caption;
        const caption = typeof captionRaw === 'string' ? captionRaw.trim().replace(/^["']|["']$/g, '') : '';
        return url ? { url, ...(caption ? { caption } : {}) } : null;
      }
      return null;
    })
    .filter((item): item is HomepageCustomerProofImage => item !== null && /^https?:\/\//i.test(item.url));
}

export function normalizeFaqItems(raw: unknown): FaqItem[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item): FaqItem | null => {
      if (!item || typeof item !== 'object') return null;
      const question = String((item as { question?: unknown }).question ?? '').trim();
      const answer = String((item as { answer?: unknown }).answer ?? '').trim();
      if (!question || !answer) return null;
      return { question, answer };
    })
    .filter((item): item is FaqItem => item !== null);
}

type LegacyHomepageFaqSource = Partial<HomepageFaqConfig> & {
  text?: string;
  textEm?: string;
  sub?: string;
};

export function normalizeLandingAds(raw: unknown): [LandingAd, LandingAd, LandingAd] {
  const base = DEFAULT_HOMEPAGE_CONFIG.landingAds;
  const arr = Array.isArray(raw) ? (raw as unknown[]) : [];
  return [0, 1, 2].map((i) => {
    const item = arr[i];
    const def = base[i]!;
    if (!item || typeof item !== 'object') return { ...def };
    const r = item as Record<string, unknown>;
    return {
      enabled: typeof r.enabled === 'boolean' ? r.enabled : def.enabled,
      type: (r.type === 'spotlight' || r.type === 'editorial' || r.type === 'story') ? r.type : def.type,
      eyebrow: typeof r.eyebrow === 'string' ? r.eyebrow : def.eyebrow,
      title: typeof r.title === 'string' ? r.title : def.title,
      body: typeof r.body === 'string' ? r.body : def.body,
      imageUrl: typeof r.imageUrl === 'string' ? r.imageUrl : def.imageUrl,
      ctaText: typeof r.ctaText === 'string' ? r.ctaText : def.ctaText,
      ctaLink: typeof r.ctaLink === 'string' ? r.ctaLink : def.ctaLink,
    } satisfies LandingAd;
  }) as [LandingAd, LandingAd, LandingAd];
}

export { getActiveHeroSlides, normalizeHeroSlides };

export function migrateHomepageFaqConfig(
  faq?: LegacyHomepageFaqSource | null,
  legacyStatement?: LegacyHomepageFaqSource | null,
): HomepageFaqConfig {
  const source = faq ?? legacyStatement ?? {};
  const items = normalizeFaqItems(source.items);

  return {
    enabled: source.enabled ?? true,
    label: source.label?.trim() || DEFAULT_HOMEPAGE_CONFIG.faq.label,
    title: source.title?.trim() || DEFAULT_HOMEPAGE_CONFIG.faq.title,
    titleEm: source.titleEm?.trim() || DEFAULT_HOMEPAGE_CONFIG.faq.titleEm,
    items: items.length ? items : DEFAULT_HOMEPAGE_CONFIG.faq.items,
  };
}

export function mergeHomepageConfig(remote: Partial<HomepageConfigDto> & { statement?: LegacyHomepageFaqSource } | null | undefined): HomepageConfigDto {
  const base = structuredClone(DEFAULT_HOMEPAGE_CONFIG);
  if (!remote) return base;

  return {
    ...base,
    ...remote,
    hero: (() => {
      const slides = normalizeHeroSlides(remote.hero ?? {});
      const hasSlides = getActiveHeroSlides({ slides }).length > 0;
      const enabled = remote.hero?.enabled === false ? false : hasSlides || Boolean(remote.hero?.enabled);
      return {
        ...base.hero,
        ...(remote.hero ?? {}),
        enabled,
        slides,
        rotationIntervalSec: remote.hero?.rotationIntervalSec ?? base.hero.rotationIntervalSec,
      };
    })(),
    featured: {
      ...base.featured,
      ...(remote.featured ?? {}),
      watchesEnabled: remote.featured?.watchesEnabled === true,
    },
    founder: {
      ...base.founder,
      ...(remote.founder ?? {}),
      carouselImages: remote.founder?.carouselImages ?? base.founder.carouselImages,
      storyParagraphs: remote.founder?.storyParagraphs ?? base.founder.storyParagraphs,
      enabled: normalizeFounderEnabled(
        remote.founder?.enabled,
        remote.founder?.carouselImages ?? base.founder.carouselImages,
      ),
    },
    valueProps: {
      ...base.valueProps,
      ...(remote.valueProps ?? {}),
      items: remote.valueProps?.items ?? base.valueProps.items,
    },
    customerProof: {
      ...base.customerProof,
      ...(remote.customerProof ?? {}),
      images: normalizeCustomerProofImages(remote.customerProof?.images),
    },
    faq: migrateHomepageFaqConfig(remote.faq, remote.statement),
    contact: { ...base.contact, ...(remote.contact ?? {}) },
    branding: {
      ...base.branding,
      ...(remote.branding ?? {}),
      navLogoUrl: String(remote.branding?.navLogoUrl ?? '').trim(),
    },
    landingAds: normalizeLandingAds(remote.landingAds),
  };
}
