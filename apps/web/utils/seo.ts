export const BRAND = 'LUXTIMEE';
export const CANONICAL_ORIGIN = 'https://www.luxtimee.com';
export const DEFAULT_TITLE = 'LUXTIMEE — Relojes de lujo';
export const DEFAULT_DESCRIPTION = 'Relojes de lujo con stock real en Colombia. Compra en línea. Por WhatsApp solo confirmamos pedidos, pagos y garantías.';
export const DEFAULT_OG_IMAGE_PATH = '/og-image.png';
export const DEFAULT_OG_IMAGE_ALT = 'LUXTIMEE — relojes de lujo en Colombia';

export type Breadcrumb = { name: string; path: string };

export type PageSeo = {
  title: string;
  description: string;
  breadcrumbs?: Breadcrumb[];
};

const PRIVATE_PREFIXES = [
  '/admin',
  '/acceso',
  '/vigilancia',
  '/carrito',
  '/checkout',
  '/mayoristas/carrito',
  '/mayoristas/checkout',
  '/mayoristas/acceso',
  '/mayoristas/catalogo',
];

export function formatDocumentTitle(title?: string | null) {
  const raw = (title ?? '').replace(/LuxTimee/g, BRAND).replace(/\s+/g, ' ').trim();
  if (!raw) return DEFAULT_TITLE;
  if (raw.includes(BRAND)) return raw;
  return `${raw} — ${BRAND}`;
}

export function canonicalPath(path: string) {
  const noHash = path.split('#')[0] ?? '/';
  const pathname = noHash.split('?')[0] || '/';
  const withSlash = pathname.startsWith('/') ? pathname : `/${pathname}`;
  if (withSlash.length > 1) return withSlash.replace(/\/+$/, '');
  return '/';
}

export function canonicalUrl(path: string) {
  return `${CANONICAL_ORIGIN}${canonicalPath(path)}`;
}

export function absoluteAssetUrl(url?: string | null) {
  const value = url?.trim();
  if (!value) return `${CANONICAL_ORIGIN}${DEFAULT_OG_IMAGE_PATH}`;
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith('//')) return `https:${value}`;
  return `${CANONICAL_ORIGIN}${value.startsWith('/') ? value : `/${value}`}`;
}

export function isNoIndexPath(path: string) {
  const clean = canonicalPath(path);
  return PRIVATE_PREFIXES.some((prefix) => clean === prefix || clean.startsWith(`${prefix}/`));
}

export function shouldEmitCanonical(path: string) {
  const clean = canonicalPath(path);
  if (clean.startsWith('/acceso')) return false;
  if (clean.startsWith('/admin')) return false;
  if (clean.startsWith('/vigilancia')) return false;
  if (clean.startsWith('/mayoristas/acceso')) return false;
  return true;
}

export const PAGE_SEO: Record<string, PageSeo> = {
  '/': {
    title: 'Relojes de lujo en Bucaramanga y Piedecuesta | LUXTIMEE',
    description: 'Relojes de lujo con stock real en Piedecuesta y Bucaramanga. Fotos reales, precio en pesos y envío a toda Colombia. Por WhatsApp solo confirmamos el pedido y el pago.',
  },
  '/catalogo': {
    title: 'Catálogo de relojes de lujo en Colombia | LUXTIMEE',
    description: 'Catálogo de relojes de lujo con stock real en Colombia. Filtra por marca, mecanismo y precio. Entrega en Bucaramanga, Piedecuesta y envío nacional.',
    breadcrumbs: [
      { name: 'Inicio', path: '/' },
      { name: 'Catálogo', path: '/catalogo' },
    ],
  },
  '/carrito': {
    title: 'Carrito — LUXTIMEE',
    description: 'Revisa los relojes que elegiste antes de confirmar tu pedido con LUXTIMEE.',
    breadcrumbs: [
      { name: 'Inicio', path: '/' },
      { name: 'Carrito', path: '/carrito' },
    ],
  },
  '/checkout': {
    title: 'Checkout — LUXTIMEE',
    description: 'Completa tus datos de entrega. Por WhatsApp solo confirmamos tu pedido y verificamos el pago.',
    breadcrumbs: [
      { name: 'Inicio', path: '/' },
      { name: 'Checkout', path: '/checkout' },
    ],
  },
  '/mayoristas': {
    title: 'Relojes al por mayor en Colombia | LUXTIMEE Mayoristas',
    description: 'Relojes al por mayor en Colombia. Precios exclusivos, pedido mínimo y acceso privado al catálogo LUXTIMEE para mayoristas autorizados.',
    breadcrumbs: [
      { name: 'Inicio', path: '/' },
      { name: 'Mayoristas', path: '/mayoristas' },
    ],
  },
  '/mayoristas/catalogo': {
    title: 'Catálogo mayorista — LUXTIMEE',
    description: 'Catálogo privado de precios mayoristas LUXTIMEE. Acceso solo con enlace autorizado.',
    breadcrumbs: [
      { name: 'Inicio', path: '/' },
      { name: 'Mayoristas', path: '/mayoristas' },
      { name: 'Catálogo', path: '/mayoristas/catalogo' },
    ],
  },
  '/mayoristas/carrito': {
    title: 'Carrito mayorista — LUXTIMEE',
    description: 'Revisa tu pedido mayorista LUXTIMEE antes de confirmarlo. Mínimo de cuatro unidades.',
  },
  '/mayoristas/checkout': {
    title: 'Checkout mayorista — LUXTIMEE',
    description: 'Confirma la entrega de tu pedido mayorista. Por WhatsApp solo verificamos el pedido y el pago.',
  },
  '/relojeria-bucaramanga': {
    title: 'Relojería en Bucaramanga y Piedecuesta | LUXTIMEE',
    description: 'Relojería LUXTIMEE en Piedecuesta, Santander. Relojes de lujo con fotos reales, entrega en Bucaramanga y el área metropolitana, y envíos a toda Colombia.',
    breadcrumbs: [
      { name: 'Inicio', path: '/' },
      { name: 'Relojería en Bucaramanga', path: '/relojeria-bucaramanga' },
    ],
  },
  '/sorteos': {
    title: 'Sorteos exclusivos — LUXTIMEE',
    description: 'Sorteos exclusivos LUXTIMEE para quienes adquieren una pieza. El registro queda al confirmar el pedido y el pago.',
    breadcrumbs: [
      { name: 'Inicio', path: '/' },
      { name: 'Sorteos', path: '/sorteos' },
    ],
  },
  '/politica-de-privacidad': {
    title: 'Política de privacidad — LUXTIMEE',
    description: 'Política de tratamiento de datos personales de LUXTIMEE. Ley 1581 de 2012 — Habeas Data Colombia.',
    breadcrumbs: [
      { name: 'Inicio', path: '/' },
      { name: 'Política de privacidad', path: '/politica-de-privacidad' },
    ],
  },
  '/terminos-y-condiciones': {
    title: 'Términos y condiciones — LUXTIMEE',
    description: 'Términos y condiciones de compra de relojes de lujo en LUXTIMEE. Envíos nacionales en Colombia.',
    breadcrumbs: [
      { name: 'Inicio', path: '/' },
      { name: 'Términos y condiciones', path: '/terminos-y-condiciones' },
    ],
  },
};

export function staticPageSeo(path: string) {
  return PAGE_SEO[canonicalPath(path)] ?? null;
}

export function serializeJsonLd(data: unknown) {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

const SERVICE_CITIES = ['Bucaramanga', 'Piedecuesta', 'Floridablanca', 'Girón'] as const;

export type LocalBusinessInput = {
  phone?: string | null;
  whatsapp?: string | null;
  openingHours?: string | null;
  sameAs?: string[] | null;
};

export function splitSameAs(raw?: string | null) {
  if (!raw) return [];
  const out: string[] = [];
  for (const part of raw.split(/[\s,]+/)) {
    const value = part.trim();
    if (!/^https?:\/\//i.test(value)) continue;
    try {
      const url = new URL(value);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') continue;
      out.push(url.toString());
    } catch {
      /* url inválida */
    }
  }
  return [...new Set(out)];
}

function cleanContact(value?: string | null) {
  const trimmed = value?.trim() ?? '';
  return trimmed || undefined;
}

export function localBusinessJsonLd(input: LocalBusinessInput = {}) {
  const node: Record<string, unknown> = {
    '@type': ['JewelryStore', 'LocalBusiness'],
    '@id': `${CANONICAL_ORIGIN}/#localbusiness`,
    name: BRAND,
    url: CANONICAL_ORIGIN,
    image: absoluteAssetUrl(DEFAULT_OG_IMAGE_PATH),
    logo: `${CANONICAL_ORIGIN}/favicon.png`,
    currenciesAccepted: 'COP',
    paymentAccepted: 'Transferencia bancaria, Nequi, Daviplata',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Piedecuesta',
      addressRegion: 'Santander',
      addressCountry: 'CO',
    },
    areaServed: SERVICE_CITIES.map((name) => ({
      '@type': 'City',
      name,
      containedInPlace: {
        '@type': 'AdministrativeArea',
        name: 'Santander',
        addressCountry: 'CO',
      },
    })),
    parentOrganization: { '@id': `${CANONICAL_ORIGIN}/#organization` },
  };

  const phone = cleanContact(input.phone);
  if (phone) node.telephone = phone;

  const hours = cleanContact(input.openingHours);
  if (hours) node.openingHours = hours;

  const sameAs = [...(input.sameAs ?? []).filter((item) => /^https?:\/\//i.test(item.trim()))];
  const whatsapp = cleanContact(input.whatsapp);
  if (whatsapp) {
    if (/^https?:\/\//i.test(whatsapp)) sameAs.push(whatsapp);
    else {
      node.contactPoint = {
        '@type': 'ContactPoint',
        telephone: whatsapp,
        contactType: 'customer service',
        availableLanguage: ['Spanish', 'es'],
      };
    }
  }
  const uniqueSameAs = [...new Set(sameAs.map((item) => item.trim()))];
  if (uniqueSameAs.length) node.sameAs = uniqueSameAs;

  return node;
}

export function faqPageJsonLd(items: { question?: string | null; answer?: string | null }[]) {
  const cleaned = items
    .map((item) => ({
      question: item.question?.trim() ?? '',
      answer: item.answer?.trim() ?? '',
    }))
    .filter((item) => item.question && item.answer);
  if (!cleaned.length) return null;
  return {
    '@type': 'FAQPage',
    '@id': `${CANONICAL_ORIGIN}/#faq`,
    mainEntity: cleaned.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export function organizationJsonLd() {
  return {
    '@type': 'Organization',
    '@id': `${CANONICAL_ORIGIN}/#organization`,
    name: BRAND,
    url: CANONICAL_ORIGIN,
    logo: `${CANONICAL_ORIGIN}/favicon.png`,
    image: absoluteAssetUrl(DEFAULT_OG_IMAGE_PATH),
    email: 'contacto@luxtimee.com',
    areaServed: 'CO',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Piedecuesta',
      addressRegion: 'Santander',
      addressCountry: 'CO',
    },
  };
}

export function websiteJsonLd() {
  return {
    '@type': 'WebSite',
    '@id': `${CANONICAL_ORIGIN}/#website`,
    name: BRAND,
    url: CANONICAL_ORIGIN,
    inLanguage: 'es-CO',
    publisher: { '@id': `${CANONICAL_ORIGIN}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: `${CANONICAL_ORIGIN}/catalogo?search={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

export function breadcrumbJsonLd(crumbs: Breadcrumb[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: canonicalUrl(crumb.path),
    })),
  };
}

export type ProductLdInput = {
  name: string;
  description: string;
  sku: string;
  brand: string;
  slug: string;
  price: number;
  currency?: string;
  availability: 'InStock' | 'OutOfStock';
  images: string[];
};

export function productJsonLd(input: ProductLdInput) {
  const url = canonicalUrl(`/producto/${input.slug}`);
  const images = input.images.map((image) => absoluteAssetUrl(image)).filter(Boolean);
  return {
    '@type': 'Product',
    '@id': `${url}#product`,
    name: input.name,
    description: input.description,
    sku: input.sku,
    url,
    image: images,
    brand: { '@type': 'Brand', name: input.brand },
    offers: {
      '@type': 'Offer',
      url,
      priceCurrency: input.currency ?? 'COP',
      price: String(input.price),
      availability: `https://schema.org/${input.availability}`,
      itemCondition: 'https://schema.org/NewCondition',
    },
  };
}

export function jsonLdGraph(nodes: Record<string, unknown>[]) {
  return {
    '@context': 'https://schema.org',
    '@graph': nodes,
  };
}

export function buildRobotsTxt(origin = CANONICAL_ORIGIN) {
  const lines = [
    'User-agent: *',
    'Allow: /',
    ...PRIVATE_PREFIXES.map((prefix) => `Disallow: ${prefix}`),
    '',
    `Sitemap: ${origin.replace(/\/$/, '')}/sitemap.xml`,
    '',
  ];
  return lines.join('\n');
}

const SITEMAP_PATHS = [
  '/',
  '/catalogo',
  '/relojeria-bucaramanga',
  '/mayoristas',
  '/sorteos',
  '/politica-de-privacidad',
  '/terminos-y-condiciones',
];

export function publicSitemapPaths() {
  return [...SITEMAP_PATHS];
}
