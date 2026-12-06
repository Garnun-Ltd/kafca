/**
 * ⚠️ CATALOGUE D'EXEMPLE FICTIF.
 *
 * Utilisé uniquement quand aucune boutique Shopify n'est branchée ET hors
 * production (local, CI, prévisualisations), pour vérifier le rendu des pages
 * du shop. Produits, prix et stocks sont inventés. Pages en noindex, hors
 * sitemap, avec un bandeau « Exemple fictif ». Jamais construit en production.
 */
import type { Collection, Product, Variant } from './types.ts';

const eur = (amount: number) => ({ amount, currencyCode: 'EUR' });

const variant = (
  id: number,
  options: Record<string, string>,
  price: number,
  availableForSale = true,
): Variant => ({
  id: `gid://shopify/ProductVariant/${id}`,
  title: Object.values(options).join(' / ') || 'Default Title',
  sku: null,
  availableForSale,
  price: eur(price),
  compareAtPrice: null,
  selectedOptions: Object.entries(options).map(([name, value]) => ({ name, value })),
});

const product = (
  p: Partial<Product> & Pick<Product, 'id' | 'handle' | 'title' | 'variants'>,
): Product => ({
  vendor: 'Exemple',
  productType: '',
  description: `${p.title} : produit fictif servant uniquement à vérifier l’affichage de la boutique. Prix et stocks inventés.`,
  descriptionHtml: `<p>${p.title} : produit fictif servant uniquement à vérifier l’affichage de la boutique. Prix et stocks inventés.</p>`,
  seoTitle: null,
  seoDescription: null,
  availableForSale: p.variants.some((v) => v.availableForSale),
  images: [],
  options: [],
  ...p,
});

export const fixtureProducts: Product[] = [
  product({
    id: 'gid://shopify/Product/1',
    handle: 'cafe-exemple',
    title: 'Café d’exemple',
    productType: 'Café',
    options: [
      { name: 'Format', values: ['250 g', '1 kg'] },
      { name: 'Mouture', values: ['Grains', 'Filtre'] },
    ],
    variants: [
      variant(11, { Format: '250 g', Mouture: 'Grains' }, 10),
      variant(12, { Format: '250 g', Mouture: 'Filtre' }, 10),
      variant(13, { Format: '1 kg', Mouture: 'Grains' }, 30),
      variant(14, { Format: '1 kg', Mouture: 'Filtre' }, 30, false),
    ],
  }),
  product({
    id: 'gid://shopify/Product/2',
    handle: 'filtre-exemple',
    title: 'Filtre d’exemple',
    productType: 'Extraction douce',
    variants: [variant(21, {}, 20)],
  }),
  product({
    id: 'gid://shopify/Product/3',
    handle: 'balance-exemple',
    title: 'Balance d’exemple',
    productType: 'Équipement',
    variants: [variant(31, {}, 40, false)],
  }),
  product({
    id: 'gid://shopify/Product/4',
    handle: 'kit-exemple',
    title: 'Kit d’exemple',
    productType: 'Kit',
    variants: [variant(41, {}, 50)],
  }),
];

const collection = (handle: string, title: string, productHandles: string[]): Collection => ({
  id: `gid://shopify/Collection/${handle}`,
  handle,
  title,
  description: `Collection d’exemple « ${title} ». Produits fictifs servant à vérifier l’affichage.`,
  seoTitle: null,
  seoDescription: null,
  image: null,
  productHandles,
});

export const fixtureCollections: Collection[] = [
  collection('cafes', 'Cafés', ['cafe-exemple']),
  collection('extraction-douce', 'Extraction douce', ['filtre-exemple', 'kit-exemple']),
  collection('equipement', 'Équipement', ['balance-exemple']),
  collection('kits', 'Kits', ['kit-exemple']),
];
