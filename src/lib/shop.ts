/**
 * Catalogue du SHOP, chargé UNE fois au build.
 *
 * Source :
 *  - « shopify »  : boutique branchée (PUBLIC_SHOPIFY_STORE_DOMAIN renseigné) ;
 *  - « fixtures » : pas de boutique, hors production → catalogue d'exemple fictif ;
 *  - « none »     : pas de boutique en production → boutique « en préparation ».
 *
 * Si l'API Shopify échoue au build, le build échoue : Netlify conserve alors
 * le déploiement précédent, et le site reste consultable.
 */
import {
  CONTEXT,
  PUBLIC_SHOPIFY_STORE_DOMAIN,
  PUBLIC_SHOPIFY_STOREFRONT_TOKEN,
  SHOPIFY_API_VERSION,
  SHOPIFY_STOREFRONT_PRIVATE_TOKEN,
} from 'astro:env/server';
import { launchCollections } from '@/data/shop';
import { readShopifyConfig, storefrontRequest, type ShopifyConfig } from './shopify/client.ts';
import { COLLECTION_PRODUCTS_QUERY, COLLECTION_QUERY, PRODUCT_QUERY } from './shopify/queries.ts';
import {
  toCollection,
  toProduct,
  type RawCollection,
  type RawProduct,
} from './shopify/normalize.ts';
import { fixtureCollections, fixtureProducts } from './shopify/fixtures.ts';
import type { Collection, Product } from './shopify/types.ts';

export type CatalogSource = 'shopify' | 'fixtures' | 'none';

export interface Catalog {
  source: CatalogSource;
  /** Collections de lancement présentes, dans l'ordre de src/data/shop.ts. */
  collections: Collection[];
  products: Map<string, Product>;
}

export const SHOP_ROOT = '/shop/';
export const collectionHref = (c: Pick<Collection, 'handle'>) => `${SHOP_ROOT}${c.handle}/`;

type PageInfo = { hasNextPage: boolean; endCursor: string | null };
type HandlePage = { nodes: { handle: string }[]; pageInfo: PageInfo };

async function fetchCollection(config: ShopifyConfig, handle: string): Promise<Collection | null> {
  const first = await storefrontRequest<{
    collection: (RawCollection & { products: HandlePage }) | null;
  }>(config, COLLECTION_QUERY, { handle });
  if (!first.collection) return null;
  const handles = first.collection.products.nodes.map((n) => n.handle);
  let page = first.collection.products.pageInfo;
  while (page.hasNextPage) {
    const next = await storefrontRequest<{ collection: { products: HandlePage } }>(
      config,
      COLLECTION_PRODUCTS_QUERY,
      { handle, cursor: page.endCursor },
    );
    handles.push(...next.collection.products.nodes.map((n) => n.handle));
    page = next.collection.products.pageInfo;
  }
  return toCollection(first.collection, handles);
}

async function fetchProducts(config: ShopifyConfig, handles: string[]): Promise<Product[]> {
  const out: Product[] = [];
  const queue = [...handles];
  const worker = async () => {
    for (let h = queue.shift(); h; h = queue.shift()) {
      const d = await storefrontRequest<{ product: RawProduct | null }>(config, PRODUCT_QUERY, {
        handle: h,
      });
      if (d.product) out.push(toProduct(d.product));
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
  return out;
}

async function loadCatalog(): Promise<Catalog> {
  const config = readShopifyConfig({
    PUBLIC_SHOPIFY_STORE_DOMAIN,
    PUBLIC_SHOPIFY_STOREFRONT_TOKEN,
    SHOPIFY_STOREFRONT_PRIVATE_TOKEN,
    SHOPIFY_API_VERSION,
  });

  if (!config) {
    if (CONTEXT === 'production') return { source: 'none', collections: [], products: new Map() };
    return {
      source: 'fixtures',
      collections: fixtureCollections,
      products: new Map(fixtureProducts.map((p) => [p.handle, p])),
    };
  }

  const found = await Promise.all(launchCollections.map((c) => fetchCollection(config, c.handle)));
  const collections = found.filter((c): c is Collection => c !== null);
  const handles = [...new Set(collections.flatMap((c) => c.productHandles))];
  const products = await fetchProducts(config, handles);

  // Textes alternatifs manquants dans Shopify : repli sur le titre du produit.
  const missingAlt = products.filter((p) => p.images.some((i) => !i.altText)).map((p) => p.handle);
  if (missingAlt.length > 0)
    console.warn(
      `[shop] TODO(client) : images sans texte alternatif dans Shopify (${missingAlt.length} produit(s)) : ${missingAlt.join(', ')}`,
    );

  return {
    source: 'shopify',
    collections: collections.map((c) => ({
      ...c,
      productHandles: c.productHandles.filter((h) => products.some((p) => p.handle === h)),
    })),
    products: new Map(products.map((p) => [p.handle, p])),
  };
}

let cache: Promise<Catalog> | undefined;
/** Catalogue mémorisé : un seul appel à Shopify par build. */
export const getCatalog = () => (cache ??= loadCatalog());

/** Collection « principale » d'un produit : URL canonique unique. */
export function primaryCollection(catalog: Catalog, handle: string): Collection | undefined {
  return catalog.collections.find((c) => c.productHandles.includes(handle));
}

export function productHref(catalog: Catalog, handle: string): string | null {
  const c = primaryCollection(catalog, handle);
  return c ? `${collectionHref(c)}${handle}/` : null;
}

export const collectionProducts = (catalog: Catalog, c: Collection) =>
  c.productHandles.map((h) => catalog.products.get(h)).filter((p): p is Product => Boolean(p));

/** Le shop a-t-il quelque chose à vendre ? (panier affiché seulement dans ce cas) */
export const shopIsOpen = (catalog: Catalog) => catalog.products.size > 0;

/** Libellé de repli d'une collection (src/data/shop.ts). */
export const collectionLabel = (c: Collection) =>
  launchCollections.find((l) => l.handle === c.handle)?.label ?? c.title;

/**
 * Appel à l'action commercial principal : la boutique si elle a des produits,
 * sinon la demande de devis Bloc Nomade (jamais un lien vers une boutique vide).
 */
export const salesCta = (catalog: Catalog) =>
  shopIsOpen(catalog)
    ? { label: 'Acheter', href: '/shop/' }
    : { label: 'Demander un devis', href: '/bloc-nomade/devis/' };
