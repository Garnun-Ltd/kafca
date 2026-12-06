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
  if (ogImage && !routeExists(new URL(ogImage).pathname))
    err(route, `og:image introuvable dans le build : ${ogImage}`);
  for (const t of ['twitter:card', 'twitter:title', 'twitter:image']) {
    if (!meta(`meta[name="${t}"]`)) err(route, `${t} manquant`);
  }

  // --- JSON-LD ----------------------------------------------------------------
  const types = [];
  for (const script of root.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const data = JSON.parse(script.textContent);
      for (const item of [data].flat()) {
        if (item['@context'] !== 'https://schema.org')
          err(route, 'JSON-LD sans @context schema.org');
        types.push(item['@type']);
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
