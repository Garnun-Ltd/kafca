/**
 * Fonctions pures MASTERCLASS (dates, durées, prix, lieux), sans dépendance
 * à Astro : testées directement par Node (tests/masterclass.test.ts).
 * TypeScript « effaçable » uniquement (pas d'enum, pas de namespace).
 */

export interface SessionLike {
  start: string;
  end?: string;
}

export interface PlaceLike {
  name: string;
  streetAddress?: string;
  postalCode?: string;
  addressLocality: string;
}

const TZ = 'Europe/Paris';

/** Sessions à venir (non terminées à `now`), triées par date de début. */
export function filterUpcoming<S extends SessionLike>(sessions: readonly S[], now: Date): S[] {
  return sessions
    .filter((s) => new Date(s.end ?? s.start) >= now)
    .sort((x, y) => Date.parse(x.start) - Date.parse(y.start));
}

export const formatDay = (iso: string) =>
  new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: TZ,
  }).format(new Date(iso));

export const formatTime = (iso: string) =>
  new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: TZ })
    .format(new Date(iso))
    .replace(':', ' h ');

export const formatDuration = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h === 0 ? `${m} min` : m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, '0')}`;
};

export const formatPrice = (eur: number) =>
  new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: Number.isInteger(eur) ? 0 : 2,
  }).format(eur);

export const formatPlace = (p: PlaceLike) =>
  [p.name, p.streetAddress, [p.postalCode, p.addressLocality].filter(Boolean).join(' ')]
    .filter(Boolean)
    .join(', ');
