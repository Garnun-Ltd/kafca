// @ts-check
import { readdirSync, readFileSync } from 'node:fs';
import { writeFile, readFile } from 'node:fs/promises';
import { defineConfig, envField } from 'astro/config';
import { loadEnv } from 'vite';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';
import tailwindcss from '@tailwindcss/vite';

/**
 * URL publique du site.
 * Ordre de priorité : PUBLIC_SITE_URL (définie à la main), puis URL (fournie
 * par Netlify en production), puis localhost pour le développement.
 */
const SITE_URL = (
  process.env.PUBLIC_SITE_URL ||
  process.env.URL ||
  'http://localhost:4321'
).replace(/\/+$/, '');

/**
 * Verrou de mise en ligne (voir CLAUDE.md, section 13).
 * Le site n'est indexable que sur le contexte Netlify « production »
 * ET si SITE_INDEXABLE=true. Tout le reste est en noindex.
 */
const INDEXABLE = process.env.CONTEXT === 'production' && process.env.SITE_INDEXABLE === 'true';

/**
 * Chemins des entrées d'une collection dont le front matter correspond (ou
 * ne correspond pas) à un motif. Sert à exclure du sitemap les pages en
 * noindex : fiches d'exemple, pages légales et guides pas encore validés.
 * @param {string} dir dossier de la collection
 * @param {RegExp} frontmatter motif cherché dans le fichier
 * @param {boolean} matches true : garder les fichiers qui contiennent le motif
 * @param {(id: string) => string} toPath id → chemin de la page
 */
function pagesWhere(dir, frontmatter, matches, toPath) {
  return readdirSync(dir)
    .filter((f) => /\.mdx?$/.test(f))
    .filter((f) => frontmatter.test(readFileSync(`${dir}/${f}`, 'utf8')) === matches)
    .map((f) => new RegExp(`^${toPath(f.replace(/\.mdx?$/, ''))}$`));
}

/** Fiches d'exemple (draft: true) : construites hors production, toujours en noindex. */
const draftMasterclassPaths = pagesWhere(
  'src/content/masterclass',
  /^draft:\s*true\s*$/m,
  true,
  (id) => `/masterclass/${id}/`,
);

/** Pages légales et guides tant que le client ne les a pas validés : noindex. */
const incompletePaths = [
  ...pagesWhere('src/content/legal', /^complete:\s*true\s*$/m, false, (id) => `/${id}/`),
  ...pagesWhere('src/content/guides', /^relu:\s*true\s*$/m, false, (id) => `/guides/${id}/`),
];
/** Index des guides : non indexé tant qu'aucun guide n'est relu. */
if (pagesWhere('src/content/guides', /^relu:\s*true\s*$/m, true, (id) => id).length === 0)
  incompletePaths.push(/^\/guides\/$/);
/** À propos : non indexée tant que l'histoire n'est pas fournie (src/data/about.ts). */
if (/^\s*story:\s*null\b/m.test(readFileSync('src/data/about.ts', 'utf8')))
  incompletePaths.push(/^\/a-propos\/$/);

/** Pages jamais indexées, même en production (panier, confirmations). */
/**
 * Boutique non branchée hors production : catalogue d'exemple fictif
 * (src/lib/shopify/fixtures.ts), en noindex, donc exclu du sitemap.
 */
const fileEnv = loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '');
const SHOP_FIXTURES =
  !(process.env.PUBLIC_SHOPIFY_STORE_DOMAIN || fileEnv.PUBLIC_SHOPIFY_STORE_DOMAIN) &&
  process.env.CONTEXT !== 'production';
const fixturePaths = SHOP_FIXTURES ? [/^\/shop\//] : [];

const NOINDEX_PATHS = [
  /^\/404\/?$/,
  /\/merci\/$/,
  /^\/panier\/$/,
  ...draftMasterclassPaths,
  ...incompletePaths,
  ...fixturePaths,
];

/**
 * Ajoute au build un en-tête X-Robots-Tag: noindex sur tout le site
 * lorsqu'il n'est pas indexable. Seconde ceinture, en plus de la balise
 * <meta name="robots"> et du robots.txt.
 * @returns {import('astro').AstroIntegration}
 */
function noindexHeaders() {
  return {
    name: 'kaffka:noindex-headers',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        if (INDEXABLE) {
          logger.info('Site indexable : aucun en-tête noindex global.');
          return;
        }
        const file = new URL('_headers', dir);
        let existing = '';
        try {
          existing = await readFile(file, 'utf8');
        } catch {
          // Pas de _headers existant : on le crée.
        }
        const block = '/*\n  X-Robots-Tag: noindex, nofollow\n';
        await writeFile(file, `${existing}${existing ? '\n' : ''}${block}`);
        logger.info('Site non indexable : X-Robots-Tag noindex ajouté à _headers.');
      },
    },
  };
}

export default defineConfig({
  site: SITE_URL,
  trailingSlash: 'always',
  // La compression HTML d'Astro supprime l'espace entre un texte et une balise
  // en ligne renvoyée à la ligne (« ou<a>… »). Netlify compresse déjà en brotli.
  compressHTML: false,
  build: {
    format: 'directory',
  },
  env: {
    schema: {
      SITE_INDEXABLE: envField.boolean({
        context: 'server',
        access: 'public',
        default: false,
      }),
      CONTEXT: envField.string({
        context: 'server',
        access: 'public',
        optional: true,
      }),
      // Shopify (phase 3) : lus au build pour générer le catalogue.
      PUBLIC_SHOPIFY_STORE_DOMAIN: envField.string({
        context: 'server',
        access: 'public',
        optional: true,
      }),
      PUBLIC_SHOPIFY_STOREFRONT_TOKEN: envField.string({
        context: 'server',
        access: 'public',
        optional: true,
      }),
      SHOPIFY_STOREFRONT_PRIVATE_TOKEN: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      SHOPIFY_API_VERSION: envField.string({
        context: 'server',
        access: 'public',
        optional: true,
      }),
    },
  },
  integrations: [
    mdx(),
    sitemap({
      filter: (page) => {
        const { pathname } = new URL(page);
        return !NOINDEX_PATHS.some((re) => re.test(pathname));
      },
    }),
    noindexHeaders(),
  ],
  vite: {
    plugins: [tailwindcss()],
    build: {
      // Aucun script ni asset intégré en ligne : la CSP (netlify.toml)
      // n'autorise que les scripts servis depuis le domaine ('self').
      assetsInlineLimit: 0,
    },
  },
});
