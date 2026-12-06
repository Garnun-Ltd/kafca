/**
 * Accès à la collection `masterclass` et mise en forme des sessions.
 */
import { getCollection, type CollectionEntry } from 'astro:content';
import { CONTEXT } from 'astro:env/server';
import { site } from '@/config/site';
import { filterUpcoming } from './masterclass-format.ts';

export {
  formatDay,
  formatDuration,
  formatPlace,
  formatPrice,
  formatTime,
} from './masterclass-format.ts';

export type Atelier = CollectionEntry<'masterclass'>;
export type Session = Atelier['data']['sessions'][number];
export type Place = NonNullable<Atelier['data']['place']>;

export const MASTERCLASS_ROOT = '/masterclass/';
export const atelierHref = (a: Atelier) => `${MASTERCLASS_ROOT}${a.id}/`;

/** Les fiches d'exemple (draft) ne sont jamais construites en production. */
export const includeDrafts = () => CONTEXT !== 'production';

export async function getAteliers(): Promise<Atelier[]> {
  const all = await getCollection('masterclass', (e) => includeDrafts() || !e.data.draft);
  return all.sort((a, b) => a.data.order - b.data.order);
}

/** Sessions à venir (au moment du build), triées. */
export const upcomingSessions = (a: Atelier, now: Date = new Date()): Session[] =>
  filterUpcoming(a.data.sessions, now);

/** Lien Luma d'une session (repli : lien de l'atelier). */
export const sessionLuma = (a: Atelier, s: Session) => s.lumaUrl ?? a.data.lumaUrl ?? null;
export const sessionPlace = (a: Atelier, s: Session) => s.place ?? a.data.place ?? null;

/**
 * Lien de contact pour les ateliers sans date (brief section 6).
 * Page contact si elle existe, sinon e-mail du site, sinon aucun lien.
 */
export function contactLink(): { href: string; label: string } | null {
  const contact = site.nav.find((n) => n.href === '/contact/');
  if (contact?.ready) return { href: '/contact/?objet=masterclass', label: 'Nous contacter' };
  if (site.contact.email)
    return { href: `mailto:${site.contact.email}?subject=Masterclass`, label: 'Nous écrire' };
  return null;
}
