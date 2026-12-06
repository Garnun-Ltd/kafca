/**
 * Conversion des réponses GraphQL en types normalisés (src/lib/shopify/types.ts).
 * Fonctions pures, testées par Node (tests/shopify.test.ts).
 */
import { IMAGE_WIDTHS } from './queries.ts';
import type {
  CartLineView,
  CartView,
  Collection,
  Money,
  Product,
  ShopImage,
  Variant,
} from './types.ts';

/* ----- Formes brutes renvoyées par l'API (sous-ensemble utile) ----- */

export interface RawMoney {
  amount: string;
  currencyCode: string;
}
export type RawImage = {
  altText: string | null;
  width: number | null;
  height: number | null;
} & Record<`w${number}`, string>;

export interface RawProduct {
  id: string;
  handle: string;
  title: string;
  vendor: string;
  productType: string;
  description: string;
  descriptionHtml: string;
  availableForSale: boolean;
  seo: { title: string | null; description: string | null };
  options: { name: string; optionValues: { name: string }[] }[];
  images: { nodes: RawImage[] };
  variants: {
    nodes: {
      id: string;
      title: string;
      sku: string | null;
      availableForSale: boolean;
      price: RawMoney;
      compareAtPrice: RawMoney | null;
      selectedOptions: { name: string; value: string }[];
    }[];
  };
}

export interface RawCollection {
  id: string;
  handle: string;
  title: string;
  description: string;
  seo: { title: string | null; description: string | null };
  image: RawImage | null;
}

export interface RawCart {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  cost: { subtotalAmount: RawMoney | null };
  lines: {
    nodes: {
      id: string;
      quantity: number;
      cost: { totalAmount: RawMoney };
      merchandise: {
        id?: string;
        title?: string;
        availableForSale?: boolean;
        image?: { altText: string | null; url: string } | null;
        product?: { title: string; handle: string };
      };
    }[];
  };
}

/* ----- Conversions ----- */

export const toMoney = (m: RawMoney): Money => ({
  amount: Number(m.amount),
  currencyCode: m.currencyCode,
});

const clean = (s: string | null | undefined) => (s && s.trim() ? s.trim() : null);

export function toImage(raw: RawImage): ShopImage {
  const srcset = IMAGE_WIDTHS.filter((w) => raw[`w${w}`]).map((w) => ({
    width: w,
    url: raw[`w${w}`],
  }));
  // Pas de déclinaison plus large que l'original (Shopify n'agrandit pas).
  let usable = raw.width ? srcset.filter((s) => s.width <= raw.width!) : srcset;
  if (usable.length === 0) usable = srcset.slice(0, 1);
  return {
    url: usable[usable.length - 1]?.url ?? '',
    srcset: usable,
    altText: clean(raw.altText),
    width: raw.width,
    height: raw.height,
  };
}

export function toProduct(raw: RawProduct): Product {
  const variants: Variant[] = raw.variants.nodes.map((v) => ({
    id: v.id,
    title: v.title,
    sku: clean(v.sku),
    availableForSale: v.availableForSale,
    price: toMoney(v.price),
    compareAtPrice: v.compareAtPrice ? toMoney(v.compareAtPrice) : null,
    selectedOptions: v.selectedOptions,
  }));
  // Une variante unique « Default Title » n'a pas d'option réelle.
  const options =
    variants.length <= 1
      ? []
      : raw.options.map((o) => ({ name: o.name, values: o.optionValues.map((v) => v.name) }));
  return {
    id: raw.id,
    handle: raw.handle,
    title: raw.title,
    vendor: raw.vendor,
    productType: raw.productType,
    description: raw.description,
    descriptionHtml: raw.descriptionHtml,
    seoTitle: clean(raw.seo.title),
    seoDescription: clean(raw.seo.description),
    availableForSale: raw.availableForSale,
    images: raw.images.nodes.map(toImage).filter((i) => i.url),
    variants,
    options,
  };
}

export function toCollection(raw: RawCollection, productHandles: string[]): Collection {
  return {
    id: raw.id,
    handle: raw.handle,
    title: raw.title,
    description: raw.description,
    seoTitle: clean(raw.seo.title),
    seoDescription: clean(raw.seo.description),
    image: raw.image ? toImage(raw.image) : null,
    productHandles,
  };
}

/**
 * Panier exposé au navigateur. L'identifiant du panier (qui contient la clé
 * secrète) n'est JAMAIS renvoyé : il reste dans le cookie HttpOnly.
 */
export function toCartView(raw: RawCart): CartView {
  const lines: CartLineView[] = raw.lines.nodes
    .filter((l) => l.merchandise.id && l.merchandise.product)
    .map((l) => ({
      id: l.id,
      quantity: l.quantity,
      total: toMoney(l.cost.totalAmount),
      variantId: l.merchandise.id!,
      variantTitle: l.merchandise.title ?? '',
      productTitle: l.merchandise.product!.title,
      productHandle: l.merchandise.product!.handle,
      availableForSale: l.merchandise.availableForSale ?? true,
      image: l.merchandise.image
        ? { url: l.merchandise.image.url, altText: clean(l.merchandise.image.altText) }
        : null,
    }));
  return {
    totalQuantity: raw.totalQuantity,
    subtotal: raw.cost.subtotalAmount ? toMoney(raw.cost.subtotalAmount) : null,
    checkoutUrl: lines.length > 0 ? raw.checkoutUrl : null,
    lines,
  };
}

/** « Default Title » : variante unique sans option, titre à masquer. */
export const isDefaultVariantTitle = (t: string) => t === 'Default Title';
