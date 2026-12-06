/**
 * Types normalisés du catalogue et du panier (indépendants du schéma GraphQL).
 * TypeScript « effaçable » : importé tel quel par Node dans les tests.
 */

export interface Money {
  amount: number;
  currencyCode: string;
}

export interface ShopImage {
  /** URL de la plus grande déclinaison (WebP via le CDN Shopify). */
  url: string;
  /** Déclinaisons pour srcset : largeur → URL. */
  srcset: { width: number; url: string }[];
  /** Texte alternatif saisi dans Shopify (null si absent). */
  altText: string | null;
  width: number | null;
  height: number | null;
}

export interface Variant {
  id: string;
  title: string;
  sku: string | null;
  availableForSale: boolean;
  price: Money;
  compareAtPrice: Money | null;
  selectedOptions: { name: string; value: string }[];
}

export interface Product {
  id: string;
  handle: string;
  title: string;
  vendor: string;
  productType: string;
  description: string;
  descriptionHtml: string;
  seoTitle: string | null;
  seoDescription: string | null;
  availableForSale: boolean;
  images: ShopImage[];
  variants: Variant[];
  /** Options réelles (ex. Format, Mouture) ; vide si variante unique. */
  options: { name: string; values: string[] }[];
}

export interface Collection {
  id: string;
  handle: string;
  title: string;
  description: string;
  seoTitle: string | null;
  seoDescription: string | null;
  image: ShopImage | null;
  /** Handles des produits, dans l'ordre de la collection Shopify. */
  productHandles: string[];
}

/** Panier tel qu'exposé au navigateur : JAMAIS l'identifiant (clé secrète). */
export interface CartView {
  totalQuantity: number;
  subtotal: Money | null;
  checkoutUrl: string | null;
  lines: CartLineView[];
}

export interface CartLineView {
  id: string;
  quantity: number;
  total: Money;
  variantId: string;
  variantTitle: string;
  productTitle: string;
  productHandle: string;
  availableForSale: boolean;
  image: { url: string; altText: string | null } | null;
}

export const EMPTY_CART: CartView = {
  totalQuantity: 0,
  subtotal: null,
  checkoutUrl: null,
  lines: [],
};
