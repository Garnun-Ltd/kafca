/**
 * Mise en forme des prix et sélection des variantes (fonctions pures).
 * Partagé par les pages (build), le script du panier et les tests.
 */
import type { Money, Product, Variant } from './types.ts';

export const formatMoney = (m: Money) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: m.currencyCode }).format(m.amount);

/** Prix le plus bas parmi les variantes (disponibles en priorité). */
export function lowestPrice(p: Product): Money | null {
  const pool = p.variants.filter((v) => v.availableForSale);
  const list = pool.length > 0 ? pool : p.variants;
  if (list.length === 0) return null;
  return list.reduce((min, v) => (v.price.amount < min.amount ? v.price : min), list[0].price);
}

/** Les prix des variantes diffèrent-ils ? (« à partir de ») */
export const hasPriceRange = (p: Product) =>
  new Set(p.variants.map((v) => v.price.amount)).size > 1;

/** Variante présélectionnée : première disponible, sinon la première. */
export const defaultVariant = (p: Product): Variant | undefined =>
  p.variants.find((v) => v.availableForSale) ?? p.variants[0];

/** Texte brut court pour les meta descriptions (≤ max caractères, sur un mot). */
export function excerpt(text: string, max = 155): string {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ') > 60 ? cut.lastIndexOf(' ') : cut.length).replace(/[\s,;:.–-]+$/, '')}…`;
}
