/**
 * Utilitaires SEO : titres, URL absolues, indexabilité, données structurées.
 */
import type {
  BreadcrumbList,
  FAQPage,
  Organization,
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
