/** Pages légales (collection `legal`) : URL à la racine du site. */
import { getCollection, type CollectionEntry } from 'astro:content';

export type LegalEntry = CollectionEntry<'legal'>;

export const legalHref = (entry: LegalEntry | string) =>
  `/${typeof entry === 'string' ? entry : entry.id}/`;

export async function getLegalPages(): Promise<LegalEntry[]> {
  return (await getCollection('legal')).sort((a, b) => a.data.order - b.data.order);
}
