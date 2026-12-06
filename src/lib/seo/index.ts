/**
 * Utilitaires SEO : titres, URL absolues, indexabilité, données structurées.
 */
import type {
  Article,
  BreadcrumbList,
  Event,
  FAQPage,
  Organization,
  Product,
  Service,
  WebSite,
  WithContext,
} from 'schema-dts';
import { CONTEXT, SITE_INDEXABLE } from 'astro:env/server';
import { site, socialUrls } from '@/config/site';

export interface Crumb {
  name: string;
  /** Chemin relatif ("/bloc-nomade/"). Absent pour la page courante. */
  href?: string;
}

/** Applique le gabarit de titre, sauf si la page fournit déjà le titre complet. */
export function buildTitle(title: string, { raw = false } = {}): string {
  return raw ? title : site.titleTemplate.replace('%s', title);
}

/** Convertit un chemin en URL absolue, avec slash final pour les pages. */
export function absoluteUrl(path: string, base: URL | string): string {
  const url = new URL(path, base);
  const isFile = /\.[a-z0-9]+$/i.test(url.pathname);
  if (!isFile && !url.pathname.endsWith('/')) url.pathname += '/';
  return url.href;
}

/**
 * Verrou de mise en ligne (CLAUDE.md, section 13) : indexable uniquement en
 * production Netlify ET avec SITE_INDEXABLE=true.
 */
export function isSiteIndexable(): boolean {
  return CONTEXT === 'production' && SITE_INDEXABLE === true;
}

export function robotsContent(pageNoindex: boolean): string {
  return isSiteIndexable() && !pageNoindex
    ? 'index, follow, max-image-preview:large, max-snippet:-1'
    : 'noindex, nofollow';
}

/* --- Données structurées --------------------------------------------- */

export function organizationSchema(base: URL): WithContext<Organization> {
  const sameAs = socialUrls();
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${base.origin}/#organization`,
    name: site.name,
    url: absoluteUrl('/', base),
    description: site.description,
    ...(sameAs.length > 0 && { sameAs }),
    ...(site.contact.email && { email: site.contact.email }),
    ...(site.contact.phone && { telephone: site.contact.phone }),
    // TODO(client) : ajouter `logo` quand le logo définitif est fourni.
  };
}

export function websiteSchema(base: URL): WithContext<WebSite> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${base.origin}/#website`,
    name: site.name,
    url: absoluteUrl('/', base),
    inLanguage: 'fr-FR',
    publisher: { '@id': `${base.origin}/#organization` },
  };
}

/** Le fil d'Ariane commence toujours par l'accueil. */
export function withHome(crumbs: Crumb[]): Crumb[] {
  return [{ name: 'Accueil', href: '/' }, ...crumbs];
}

export function breadcrumbSchema(
  crumbs: Crumb[],
  base: URL,
  currentPath: string,
): WithContext<BreadcrumbList> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: absoluteUrl(c.href ?? currentPath, base),
    })),
  };
}

export interface FaqEntry {
  question: string;
  answer: string;
}

/**
 * Service (pages BLOC NOMADE). Uniquement des informations visibles :
 * nom, description, type, zone affichée sur le site.
 */
export function serviceSchema(
  opts: { name: string; description: string; serviceType: string; path: string },
  base: URL,
): WithContext<Service> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: opts.name,
    description: opts.description,
    serviceType: opts.serviceType,
    url: absoluteUrl(opts.path, base),
    provider: { '@id': `${base.origin}/#organization` },
    areaServed: { '@type': 'AdministrativeArea', name: 'Île-de-France' },
  };
}

/** FAQPage : uniquement pour une FAQ réellement affichée sur la page. */
export function faqSchema(items: FaqEntry[]): WithContext<FAQPage> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((i) => ({
      '@type': 'Question',
      name: i.question,
      acceptedAnswer: { '@type': 'Answer', text: i.answer },
    })),
  };
}

/**
 * Event (fiches masterclass) : UNIQUEMENT pour une session réellement datée,
 * avec un lieu (exigé par Google) ; prix et lien Luma s'ils sont renseignés.
 */
export function eventSchema(
  opts: {
    name: string;
    description: string;
    path: string;
    start: string;
    end?: string;
    place: {
      name: string;
      streetAddress?: string;
      postalCode?: string;
      addressLocality: string;
    };
    priceEur: number | null;
    bookingUrl: string | null;
  },
  base: URL,
): WithContext<Event> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: opts.name,
    description: opts.description,
    url: absoluteUrl(opts.path, base),
    startDate: opts.start,
    ...(opts.end && { endDate: opts.end }),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: {
      '@type': 'Place',
      name: opts.place.name,
      address: {
        '@type': 'PostalAddress',
        ...(opts.place.streetAddress && { streetAddress: opts.place.streetAddress }),
        ...(opts.place.postalCode && { postalCode: opts.place.postalCode }),
        addressLocality: opts.place.addressLocality,
        addressCountry: 'FR',
      },
    },
    organizer: { '@id': `${base.origin}/#organization` },
    ...(opts.bookingUrl && {
      offers: {
        '@type': 'Offer',
        url: opts.bookingUrl,
        availability: 'https://schema.org/InStock',
        ...(opts.priceEur !== null && { price: opts.priceEur, priceCurrency: 'EUR' }),
      },
    }),
  };
}

/**
 * Fiche produit : Product + une Offer par variante (prix, devise, disponibilité).
 * Uniquement des données affichées sur la page (prix de chaque variante).
 */
export function productSchema(
  opts: {
    name: string;
    description: string;
    path: string;
    brand: string;
    images: string[];
    variants: {
      id: string;
      name: string;
      sku: string | null;
      price: number;
      currency: string;
      available: boolean;
    }[];
  },
  base: URL,
): WithContext<Product> {
  const url = absoluteUrl(opts.path, base);
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: opts.name,
    description: opts.description,
    url,
    ...(opts.images.length > 0 && { image: opts.images }),
    ...(opts.brand && { brand: { '@type': 'Brand', name: opts.brand } }),
    offers: opts.variants.map((v) => ({
      '@type': 'Offer',
      ...(opts.variants.length > 1 && { name: v.name }),
      ...(v.sku && { sku: v.sku }),
      url,
      price: v.price.toFixed(2),
      priceCurrency: v.currency,
      availability: v.available ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
    })),
  };
}

/**
 * Article (guides) : titre, description, image et date affichés sur la page.
 * Auteur et éditeur : l'organisation (aucun nom de personne non validé).
 */
export function articleSchema(
  opts: {
    headline: string;
    description: string;
    path: string;
    image?: string;
    datePublished?: string | null;
  },
  base: URL,
): WithContext<Article> {
  const org = { '@id': `${base.origin}/#organization` };
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: opts.headline,
    description: opts.description,
    url: absoluteUrl(opts.path, base),
    mainEntityOfPage: absoluteUrl(opts.path, base),
    inLanguage: 'fr-FR',
    ...(opts.image && { image: [absoluteUrl(opts.image, base)] }),
    ...(opts.datePublished && { datePublished: opts.datePublished }),
    author: org,
    publisher: org,
  };
}
