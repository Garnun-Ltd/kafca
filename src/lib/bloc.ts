/**
 * Accès à la collection `bloc` : tri, URL de chaque offre.
 */
import { getCollection, type CollectionEntry } from 'astro:content';

export type BlocEntry = CollectionEntry<'bloc'>;

export const BLOC_ROOT = '/bloc-nomade/';
export const BLOC_QUOTE = '/bloc-nomade/devis/';

/** L'entrée « concept » est la page racine de la section. */
export const blocHref = (entry: BlocEntry) =>
  entry.id === 'concept' ? BLOC_ROOT : `${BLOC_ROOT}${entry.id}/`;

export async function getBlocEntries(): Promise<BlocEntry[]> {
  const entries = await getCollection('bloc');
  return entries.sort((a, b) => a.data.order - b.data.order);
}

/** Offres seules (sans la page concept). */
export async function getBlocOffers(): Promise<BlocEntry[]> {
  return (await getBlocEntries()).filter((e) => e.id !== 'concept');
}
