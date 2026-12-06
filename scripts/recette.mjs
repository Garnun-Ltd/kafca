#!/usr/bin/env node
/**
 * Recette automatisée (phase 5) — parcours dans un vrai navigateur.
 *
 * À lancer sur le site généré, servi en local :
 *   npm run build && npm run preview      (dans un terminal)
 *   npm run recette                        (dans un autre)
 *
 * Nécessite Playwright et Chromium (hors dépendances du projet) :
 *   npx playwright install chromium
 *
 * Vérifie, sur chaque page de dist/ :
 *  - mobile (390 px) et desktop (1280 px) : aucun débordement horizontal,
 *    aucune erreur console, aucune ressource du site en erreur ;
 *  - « animations réduites » : le h1 est entièrement visible immédiatement.
 * Puis les parcours :
 *  - clavier : lien d'évitement au premier Tab, focus visible ;
 *  - menu mobile (sans JavaScript, <details>) ;
 *  - formulaires devis et contact : pré-sélection, validation, messages ;
 *  - panier (API simulée) : ajout, tiroir, Échap, réouverture, checkout ;
 *  - page 404 : liens vers les trois activités.
 *
 * Usage : node scripts/recette.mjs [url]   (défaut : http://localhost:4321)
 */
import { readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { createRequire } from 'node:module';

// Playwright est installé hors du projet : résolution CommonJS (NODE_PATH).
const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = (process.argv[2] ?? 'http://localhost:4321').replace(/\/$/, '');
const DIST = 'dist';
const results = [];
const ok = (name) => results.push({ name, ok: true });
const ko = (name, detail) => results.push({ name, ok: false, detail });
const check = (name, condition, detail = '') => (condition ? ok(name) : ko(name, detail));

function pages(dir = DIST) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...pages(full));
    else if (entry === 'index.html') {
      const rel = relative(DIST, dir).split(sep).join('/');
      out.push(rel ? `/${rel}/` : '/');
    }
  }
  return out.sort();
}

const browser = await chromium.launch();

/* --- 1. Toutes les pages, mobile et desktop ------------------------------- */
const routes = pages();
const viewports = [
  { tag: 'mobile', width: 390, height: 844 },
  { tag: 'desktop', width: 1280, height: 800 },
];
for (const vp of viewports) {
  const ctx = await browser.newContext({ viewport: vp });
  for (const route of routes) {
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => {
      if (r.url().startsWith(BASE) && r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
    });
    await page.goto(BASE + route, { waitUntil: 'networkidle' });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    check(`${vp.tag} ${route} : pas de débordement horizontal`, overflow <= 1, `${overflow}px`);
    check(`${vp.tag} ${route} : aucune erreur`, errors.length === 0, errors.join(' | '));
    await page.close();
  }
  await ctx.close();
}

/* --- 2. Animations réduites : tout est visible tout de suite -------------- */
{
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  for (const route of routes) {
    const page = await ctx.newPage();
    await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(50);
    const hidden = await page.evaluate(
      () =>
        [...document.querySelectorAll('h1, h1 *')].filter(
          (el) => Number(getComputedStyle(el).opacity) < 1,
        ).length,
    );
    check(
      `animations réduites ${route} : h1 entièrement visible`,
      hidden === 0,
      `${hidden} élément(s)`,
    );
    await page.close();
  }
  await ctx.close();
}

/* --- 3. Clavier et menu mobile -------------------------------------------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/`);
  await page.keyboard.press('Tab');
  const first = await page.evaluate(() => ({
    cls: document.activeElement?.className ?? '',
    outline: getComputedStyle(document.activeElement).outlineStyle,
  }));
  check('clavier : premier Tab sur « Aller au contenu »', first.cls.includes('skip-link'));
  check('clavier : focus visible', first.outline !== 'none', first.outline);
  await ctx.close();

  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    javaScriptEnabled: false,
  });
  const m = await mobile.newPage();
  await m.goto(`${BASE}/`);
  await m.click('summary');
  const visible = await m
    .locator('nav[aria-label="Navigation principale (mobile)"] a')
    .first()
    .isVisible();
  check('menu mobile sans JavaScript : liens affichés', visible);
  await mobile.close();
}

/* --- 4. Formulaires ------------------------------------------------------- */
async function formCheck(name, url, radioName, expected, formSel, netlifyForms) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(BASE + url);
  const checked = await page.locator(`input[name="${radioName}"][value="${expected}"]`).isChecked();
  check(`${name} : objet pré-sélectionné depuis l'URL`, checked);
  const declared = await page.locator('form[data-netlify="true"]').count();
  check(
    `${name} : ${netlifyForms} formulaire(s) déclaré(s) à Netlify`,
    declared === netlifyForms,
    `${declared}`,
  );
  await page.locator(`${formSel} button[type="submit"]`).click();
  const summary = (await page.locator(`${formSel} [data-summary]`).textContent())?.trim() ?? '';
  check(
    `${name} : envoi vide refusé avec un résumé des erreurs`,
    summary.startsWith('Vérifiez'),
    summary,
  );
  const invalidFocused = await page.evaluate(
    () => document.activeElement?.getAttribute('aria-invalid') === 'true',
  );
  check(`${name} : focus sur le premier champ en erreur`, invalidFocused);
  check(
    `${name} : toujours sur la page (pas d'envoi)`,
    page.url().startsWith(BASE + url.split('?')[0]),
  );
  await ctx.close();
}
await formCheck(
  'devis',
  '/bloc-nomade/devis/?besoin=location',
  'besoin',
  'location',
  'form.quote-form',
  1,
);
await formCheck('contact', '/contact/?objet=bloc', 'objet', 'bloc', 'form.contact-form', 4);

/* --- 5. Panier et checkout (API simulée) ---------------------------------- */
{
  const product = routes.find((r) => /^\/shop\/[^/]+\/[^/]+\/$/.test(r));
  if (!product) {
    ok('panier : aucune fiche produit (boutique fermée), parcours non applicable');
  } else {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    const line = {
      id: 'gid://shopify/CartLine/1',
      quantity: 1,
      total: { amount: 10, currencyCode: 'EUR' },
      variantId: 'gid://shopify/ProductVariant/1',
      variantTitle: 'Default Title',
      productTitle: 'Produit de recette',
      productHandle: product.split('/')[3],
      availableForSale: true,
      image: null,
    };
    const full = {
      totalQuantity: 1,
      subtotal: { amount: 10, currencyCode: 'EUR' },
      checkoutUrl: 'https://checkout.recette.test/c/1',
      lines: [line],
    };
    let posted = null;
    await page.route('**/api/panier', async (route) => {
      if (route.request().method() === 'POST') posted = route.request().postDataJSON();
      await route.fulfill({ json: { cart: full } });
    });
    await page.route('https://checkout.recette.test/**', (route) =>
      route.fulfill({ contentType: 'text/html', body: '<title>Checkout</title>' }),
    );
    await page.goto(BASE + product, { waitUntil: 'networkidle' });
    const add = page.locator('[data-add-button]');
    if (await add.isDisabled()) {
      ok('panier : produit épuisé, ajout désactivé (attendu)');
    } else {
      await add.click();
      const dialog = page.locator('dialog[data-cart-drawer]');
      await dialog.waitFor({ state: 'visible' });
      check('panier : requête d’ajout envoyée', posted?.action === 'add', JSON.stringify(posted));
      check(
        'panier : tiroir ouvert avec la ligne',
        (await dialog.locator('[data-cart-lines] li').count()) === 1,
      );
      check(
        'panier : pastille à 1',
        (await page.locator('[data-cart-count]').first().textContent())?.trim() === '1',
      );
      await page.keyboard.press('Escape');
      check('panier : Échap ferme le tiroir', !(await dialog.isVisible()));
      await page.locator('[data-cart-open]').click();
      await dialog.waitFor({ state: 'visible' });
      check('panier : réouverture depuis l’en-tête', await dialog.isVisible());
      await Promise.all([
        page.waitForURL('https://checkout.recette.test/**'),
        dialog.locator('[data-cart-checkout]').click(),
      ]);
      check(
        'panier : départ vers le checkout Shopify',
        page.url().startsWith('https://checkout.recette.test/'),
      );
    }
    await ctx.close();
  }
}

/* --- 6. Page 404 ------------------------------------------------------------ */
{
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(`${BASE}/404/`);
  const hrefs = await page
    .locator('main a')
    .evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  for (const h of ['/bloc-nomade/', '/masterclass/', '/shop/'])
    check(`404 : lien vers ${h}`, hrefs.includes(h), hrefs.join(', '));
  await ctx.close();
}

await browser.close();

const failed = results.filter((r) => !r.ok);
for (const r of failed) console.error(`✖  ${r.name}${r.detail ? ` — ${r.detail}` : ''}`);
console.log(`\nRecette : ${results.length - failed.length}/${results.length} contrôles réussis.`);
process.exit(failed.length > 0 ? 1 : 0);
