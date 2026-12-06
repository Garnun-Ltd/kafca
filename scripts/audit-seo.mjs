#!/usr/bin/env node
/**
 * Audit SEO du site généré (dist/) — critères d'acceptation du brief, section 5.
 *
 * Échoue (code 1) si une page ne respecte pas :
 *  - un seul <h1> ;
 *  - <title> et meta description présents et uniques sur le site ;
 *  - canonical absolue, avec slash final, égale à l'URL de la page ;
 *  - meta robots présente ;
 *  - Open Graph (title, description, url, image) et Twitter Card ;
 *  - fil d'Ariane visible + JSON-LD BreadcrumbList (sauf accueil) ;
 *  - JSON-LD analysable, avec @context schema.org ;
 *  - attribut alt sur chaque <img> ;
 *  - liens internes pointant vers une page existante, avec slash final.
 *  - FAQPage : chaque question et réponse balisée est visible dans la page ;
 *  - pages BLOC NOMADE : JSON-LD Service et lien vers le devis ;
 *  - pages de confirmation (/merci/) en noindex ;
 *  - chaque champ de formulaire a un libellé ;
 *  - Event : seulement sur une fiche atelier, avec date de début et lieu,
 *    date visible (<time datetime>) et lien de réservation présent ;
 *  - fiche atelier : un lien Luma ou la mention « Dates à venir » ;
 *  - liens target="_blank" avec rel="noopener" ;
 *  - fiches d'exemple (data-draft) et pages à compléter (data-incomplete)
 *    en noindex et hors sitemap ;
 *  - site indexable : aucune page noindex dans le sitemap ;
 *  - Product (avec Offer complètes, prix affichés) sur chaque fiche produit
 *    et seulement là ;
 *  - guides : JSON-LD Article et lien vers un atelier ou un produit.
 * Avertit (sans échouer) si une fiche produit n'a pas de guide associé.
 * Vérifie aussi la présence de robots.txt et du sitemap.
 *
 * Usage : node scripts/audit-seo.mjs [dossier]   (défaut : dist)
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { parse } from 'node-html-parser';

const DIST = process.argv[2] ?? 'dist';
const errors = [];
const warnings = [];
const err = (page, msg) => errors.push(`${page} — ${msg}`);
const warn = (page, msg) => warnings.push(`${page} — ${msg}`);

if (!existsSync(DIST)) {
  console.error(`Dossier introuvable : ${DIST}. Lancer « npm run build » d'abord.`);
  process.exit(1);
}

/** Liste récursive des fichiers HTML. */
function htmlFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return htmlFiles(full);
    return name.endsWith('.html') ? [full] : [];
  });
}

/** dist/a/b/index.html → /a/b/ ; dist/404.html → /404 */
function toRoute(file) {
  const rel = relative(DIST, file).split(sep).join('/');
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return `/${rel.slice(0, -'index.html'.length)}`;
  return `/${rel.replace(/\.html$/, '')}`;
}

/** Une route interne existe-t-elle dans le build ? */
function routeExists(pathname) {
  const clean = decodeURIComponent(pathname);
  if (/\.[a-z0-9]+$/i.test(clean)) return existsSync(join(DIST, clean));
  return existsSync(join(DIST, clean, 'index.html'));
}

const files = htmlFiles(DIST);

// URLs listées dans le sitemap (chemins).
const sitemapPaths = new Set(
  readdirSync(DIST)
    .filter((f) => /^sitemap-\d+\.xml$/.test(f))
    .flatMap((f) =>
      [...readFileSync(join(DIST, f), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(
        (m) => new URL(m[1]).pathname,
      ),
    ),
);
const homeIndexable = !/name="robots" content="[^"]*noindex/.test(
  readFileSync(join(DIST, 'index.html'), 'utf8'),
);
const titles = new Map();
const descriptions = new Map();

for (const file of files) {
  const route = toRoute(file);
  const is404 = route === '/404';
  const isHome = route === '/';
  const root = parse(readFileSync(file, 'utf8'));
  const meta = (sel) => root.querySelector(sel)?.getAttribute('content')?.trim() ?? '';

  // --- Titres -----------------------------------------------------------
  const h1s = root.querySelectorAll('h1');
  if (h1s.length !== 1) err(route, `${h1s.length} balise(s) <h1> (1 attendue)`);

  const title = root.querySelector('title')?.text.trim() ?? '';
  if (!title) err(route, '<title> manquant');
  else if (title.length > 65) warn(route, `<title> long (${title.length} car., ~60 conseillés)`);
  if (title) titles.set(title, [...(titles.get(title) ?? []), route]);

  const description = meta('meta[name="description"]');
  if (!description) err(route, 'meta description manquante');
  else if (description.length > 160)
    warn(route, `meta description longue (${description.length} car., ~155 conseillés)`);
  if (description) descriptions.set(description, [...(descriptions.get(description) ?? []), route]);

  // --- Robots -------------------------------------------------------------
  const robots = meta('meta[name="robots"]');
  if (!robots) err(route, 'meta robots manquante');
  if (is404 && !robots.includes('noindex')) err(route, 'la 404 doit être en noindex');

  // --- Canonical ------------------------------------------------------------
  const canonical = root.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? '';
  if (!canonical) err(route, 'canonical manquante');
  else if (!/^https?:\/\//.test(canonical)) err(route, `canonical non absolue : ${canonical}`);
  else if (!is404) {
    const { pathname } = new URL(canonical);
    if (!pathname.endsWith('/')) err(route, `canonical sans slash final : ${canonical}`);
    if (pathname !== route) err(route, `canonical (${pathname}) ≠ URL de la page`);
  }

  // --- Open Graph / Twitter -------------------------------------------------
  for (const p of ['og:title', 'og:description', 'og:url', 'og:image', 'og:type']) {
    if (!meta(`meta[property="${p}"]`)) err(route, `${p} manquant`);
  }
  const ogImage = meta('meta[property="og:image"]');
  if (ogImage && !/^https?:\/\//.test(ogImage)) err(route, 'og:image non absolue');
  // Image Open Graph du site : doit exister dans le build (les images
  // produits viennent du CDN Shopify et ne sont pas vérifiées ici).
  const siteOrigin = canonical && /^https?:\/\//.test(canonical) ? new URL(canonical).origin : null;
  if (ogImage && new URL(ogImage).origin === siteOrigin && !routeExists(new URL(ogImage).pathname))
    err(route, `og:image introuvable dans le build : ${ogImage}`);
  for (const t of ['twitter:card', 'twitter:title', 'twitter:image']) {
    if (!meta(`meta[name="${t}"]`)) err(route, `${t} manquant`);
  }

  // --- JSON-LD ----------------------------------------------------------------
  const types = [];
  const jsonLd = [];
  for (const script of root.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const data = JSON.parse(script.textContent);
      for (const item of [data].flat()) {
        if (item['@context'] !== 'https://schema.org')
          err(route, 'JSON-LD sans @context schema.org');
        types.push(item['@type']);
        jsonLd.push(item);
      }
    } catch (e) {
      err(route, `JSON-LD invalide : ${e.message}`);
    }
  }

  // --- Fil d'Ariane -------------------------------------------------------------
  if (!isHome) {
    if (!root.querySelector('nav[aria-label="Fil d’Ariane"]'))
      err(route, 'fil d’Ariane visible manquant');
    if (!types.includes('BreadcrumbList')) err(route, 'JSON-LD BreadcrumbList manquant');
  } else {
    for (const t of ['Organization', 'WebSite'])
      if (!types.includes(t)) err(route, `JSON-LD ${t} manquant sur l’accueil`);
  }

  // --- FAQPage : uniquement pour une FAQ visible --------------------------------
  // Texte affiché : on retire les <script> (dont le JSON-LD lui-même).
  const main = parse(root.querySelector('main')?.innerHTML ?? '');
  main.querySelectorAll('script, style').forEach((el) => el.remove());
  const visibleText = main.text.replace(/\s+/g, ' ');
  for (const faq of jsonLd.filter((i) => i['@type'] === 'FAQPage')) {
    for (const q of faq.mainEntity ?? []) {
      if (!visibleText.includes(q.name)) err(route, `FAQPage : question non visible « ${q.name} »`);
      if (!visibleText.includes(q.acceptedAnswer?.text))
        err(route, `FAQPage : réponse non visible pour « ${q.name} »`);
    }
  }

  // --- Section BLOC NOMADE : Service + lien vers le devis -------------------------
  const isBlocOffer = route.startsWith('/bloc-nomade/') && !route.startsWith('/bloc-nomade/devis/');
  if (isBlocOffer) {
    if (!types.includes('Service')) err(route, 'JSON-LD Service manquant (page BLOC)');
    const toQuote = root
      .querySelectorAll('main a[href]')
      .some((a) => new URL(a.getAttribute('href'), 'http://x').pathname === '/bloc-nomade/devis/');
    if (!toQuote) err(route, 'aucun lien vers /bloc-nomade/devis/ (maillage BLOC)');
  }

  // --- Pages de confirmation : jamais indexées ------------------------------------
  if (/\/merci\/$/.test(route) && !robots.includes('noindex'))
    err(route, 'page de confirmation sans noindex');

  // --- Masterclass : Event seulement pour une date réelle et visible ----------------
  const isAtelier = /^\/masterclass\/[^/]+\/$/.test(route);
  const mainLinks = root.querySelectorAll('main a[href]').map((a) => a.getAttribute('href'));
  const visibleDates = new Set(
    root.querySelectorAll('main time[datetime]').map((t) => t.getAttribute('datetime')),
  );
  for (const ev of jsonLd.filter((i) => i['@type'] === 'Event')) {
    if (!isAtelier) err(route, 'JSON-LD Event hors d’une fiche atelier');
    if (!ev.startDate) err(route, 'Event sans startDate');
    else if (!visibleDates.has(ev.startDate))
      err(route, `Event : date ${ev.startDate} non affichée dans la page`);
    if (!ev.location?.name || !ev.location?.address?.addressLocality)
      err(route, 'Event sans lieu complet');
    if (ev.offers?.url && !mainLinks.includes(ev.offers.url))
      err(route, `Event : lien de réservation absent de la page (${ev.offers.url})`);
  }
  if (isAtelier) {
    // Bloc de réservation de la fiche (et non les cartes des autres ateliers).
    const booking = root.querySelector('main [data-booking]');
    const hasLuma = (booking?.querySelectorAll('a[href]') ?? []).some((a) =>
      /^https:\/\/(lu\.ma|(www\.)?luma\.com)\//.test(a.getAttribute('href')),
    );
    const noDate = (booking?.text ?? '').replace(/\s+/g, ' ').includes('Dates à venir');
    if (!booking) err(route, 'fiche atelier sans bloc de réservation');
    else if (!hasLuma && !noDate)
      err(route, 'fiche atelier sans lien Luma ni mention « Dates à venir »');
  }

  // --- Shop : Product sur chaque fiche produit, prix balisés visibles ---------------
  const isProductPage = /^\/shop\/[^/]+\/[^/]+\/$/.test(route);
  const products = jsonLd.filter((i) => i['@type'] === 'Product');
  if (isProductPage && products.length !== 1)
    err(route, 'fiche produit sans JSON-LD Product unique');
  if (!isProductPage && products.length > 0) err(route, 'JSON-LD Product hors d’une fiche produit');
  const euro = (n) =>
    new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })
      .format(Number(n))
      .replace(/\s/g, ' ');
  const visibleNoNbsp = visibleText.replace(/\s/g, ' ');
  for (const pr of products) {
    const offers = [pr.offers ?? []].flat();
    if (offers.length === 0) err(route, 'Product sans Offer');
    for (const o of offers) {
      if (!o.price || !o.priceCurrency || !o.availability)
        err(route, 'Offer incomplète (prix, devise, disponibilité)');
      else if (o.priceCurrency === 'EUR' && !visibleNoNbsp.includes(euro(o.price)))
        err(route, `Offer : prix ${euro(o.price)} non affiché dans la page`);
    }
  }

  // --- Guides : Article + maillage (atelier ou produits) ; fiches produit → guide --------
  const isGuidePage = /^\/guides\/[^/]+\/$/.test(route);
  const hrefs = root.querySelectorAll('a[href]').map((a) => a.getAttribute('href'));
  if (isGuidePage) {
    if (!types.includes('Article')) err(route, 'JSON-LD Article manquant (guide)');
    const linksOut = hrefs.some(
      (h) => /^\/masterclass\/[^/]+\/$/.test(h) || /^\/shop\/[^/]+\/[^/]+\/$/.test(h),
    );
    if (!linksOut) err(route, 'guide sans lien vers un atelier ni vers un produit');
  }
  if (isProductPage && !hrefs.some((h) => /^\/guides\/[^/]+\/$/.test(h)))
    warn(
      route,
      'fiche produit sans guide associé (renseigner `produits` ou `collections` d’un guide)',
    );

  // --- Liens externes ouverts dans un nouvel onglet ----------------------------------
  for (const a of root.querySelectorAll('a[target="_blank"]')) {
    if (!(a.getAttribute('rel') ?? '').split(/\s+/).includes('noopener'))
      err(route, `target="_blank" sans rel="noopener" : ${a.getAttribute('href')}`);
  }

  // --- Sitemap : pas de page non indexable ---------------------------------------------
  const isDraft = Boolean(root.querySelector('[data-draft]'));
  if (isDraft && !robots.includes('noindex')) err(route, 'fiche d’exemple sans noindex');
  const isIncomplete = Boolean(root.querySelector('[data-incomplete]'));
  if (isIncomplete && !robots.includes('noindex'))
    err(route, 'page à compléter (TODO client) sans noindex');
  if (
    (isDraft || isIncomplete || (homeIndexable && robots.includes('noindex'))) &&
    sitemapPaths.has(route)
  )
    err(route, 'page non indexable listée dans le sitemap');

  // --- Formulaires : chaque champ a un libellé -------------------------------------
  for (const control of root.querySelectorAll('input, select, textarea')) {
    const type = control.getAttribute('type');
    if (['hidden', 'submit', 'button'].includes(type)) continue;
    if (control.closest('[aria-hidden="true"]')) continue; // pot de miel
    const id = control.getAttribute('id');
    const labelled =
      control.hasAttribute('aria-label') ||
      control.hasAttribute('aria-labelledby') ||
      control.closest('label') ||
      (id && root.querySelector(`label[for="${id}"]`));
    if (!labelled)
      err(route, `champ sans libellé : ${control.getAttribute('name') ?? control.tagName}`);
  }

  // --- Images ---------------------------------------------------------------------
  for (const img of root.querySelectorAll('img')) {
    if (!img.hasAttribute('alt'))
      err(route, `<img> sans alt : ${img.getAttribute('src') ?? '(sans src)'}`);
    if (!img.hasAttribute('width') || !img.hasAttribute('height'))
      err(route, `<img> sans dimensions explicites : ${img.getAttribute('src')}`);
  }

  // --- Liens internes ---------------------------------------------------------------
  for (const a of root.querySelectorAll('a[href]')) {
    const href = a.getAttribute('href');
    if (!href || /^(https?:|mailto:|tel:|#)/.test(href)) continue;
    const { pathname } = new URL(href, 'http://x');
    const isFile = /\.[a-z0-9]+$/i.test(pathname);
    if (!isFile && !pathname.endsWith('/')) err(route, `lien sans slash final : ${href}`);
    if (!routeExists(pathname)) err(route, `lien interne cassé : ${href}`);
  }
}

// --- Unicité à l'échelle du site --------------------------------------------------
for (const [value, routes] of titles)
  if (routes.length > 1) errors.push(`<title> dupliqué « ${value} » : ${routes.join(', ')}`);
for (const [value, routes] of descriptions)
  if (routes.length > 1)
    errors.push(`meta description dupliquée « ${value.slice(0, 50)}… » : ${routes.join(', ')}`);

// --- Fichiers du site --------------------------------------------------------------
for (const f of ['robots.txt', 'sitemap-index.xml']) {
  if (!existsSync(join(DIST, f))) errors.push(`${f} manquant`);
}

// --- Rapport -------------------------------------------------------------------------
for (const w of warnings) console.warn(`⚠  ${w}`);
if (errors.length > 0) {
  for (const e of errors) console.error(`✖  ${e}`);
  console.error(`\nAudit SEO : ${errors.length} erreur(s) sur ${files.length} page(s).`);
  process.exit(1);
}
console.log(`✔  Audit SEO : ${files.length} page(s) conformes.`);
