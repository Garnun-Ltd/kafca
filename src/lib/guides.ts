/**
 * Guides et recettes : URL, tri et maillage interne (brief section 5).
 * - guide → atelier lié et produits concernés ;
 * - fiche produit → guide(s) correspondant(s) ;
 * - fiche atelier → guides qui y renvoient.
 */
import { getCollection, type CollectionEntry } from 'astro:content';
import { collectionProducts, type Catalog } from './shop';
import type { Product } from './shopify/types';

export type Guide = CollectionEntry<'guides'>;

export const GUIDES_ROOT = '/guides/';
export const guideHref = (g: Guide) => `${GUIDES_ROOT}${g.id}/`;

export async function getGuides(): Promise<Guide[]> {
  return (await getCollection('guides')).sort((a, b) => a.data.order - b.data.order);
}

/**
 * Produits d'un guide : les handles listés s'ils existent dans le catalogue,
 * sinon les premiers produits de ses collections.
 */
export function guideProducts(catalog: Catalog, guide: Guide, max = 3): Product[] {
  const listed = guide.data.produits
    .map((h) => catalog.products.get(h))
    .filter((p): p is Product => Boolean(p));
  if (listed.length > 0) return listed.slice(0, max);
  const seen = new Set<string>();
  const out: Product[] = [];
  const wanted: readonly string[] = guide.data.collections;
  for (const c of catalog.collections.filter((c) => wanted.includes(c.handle))) {
    for (const p of collectionProducts(catalog, c)) {
      if (out.length >= max) return out;
      if (!seen.has(p.handle)) {
        seen.add(p.handle);
        out.push(p);
      }
    }
  }
  return out;
}

/**
 * Guides à proposer sur une fiche produit : ceux qui citent le produit,
 * sinon ceux qui couvrent l'une de ses collections.
 */
export function guidesForProduct(guides: Guide[], catalog: Catalog, handle: string): Guide[] {
  const named = guides.filter((g) => g.data.produits.includes(handle));
  if (named.length > 0) return named;
  const productCollections = catalog.collections
    .filter((c) => c.productHandles.includes(handle))
    .map((c) => c.handle);
  return guides.filter((g) =>
    g.data.collections.some((c: string) => productCollections.includes(c)),
  );
}

/** Guides qui renvoient vers un atelier. */
export const guidesForAtelier = (guides: Guide[], atelierId: string) =>
  guides.filter((g) => g.data.atelier?.id === atelierId);
