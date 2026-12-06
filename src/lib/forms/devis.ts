/**
 * Formulaire de devis BLOC NOMADE — règles de validation UNIQUES,
 * partagées par le navigateur (src/components/forms/QuoteForm.astro)
 * et le serveur (netlify/functions/devis.mts).
 *
 * TypeScript « effaçable » uniquement (pas d'enum, pas de namespace) :
 * le fichier est exécuté tel quel par Node pour les tests.
 */

export const DEVIS_FORM_NAME = 'devis';
export const DEVIS_ENDPOINT = '/api/devis';
export const DEVIS_THANKS = '/bloc-nomade/devis/merci/';
export const DEVIS_PAGE = '/bloc-nomade/devis/';
/** Champ pot de miel : invisible pour un humain, rempli par les robots. */
export const HONEYPOT = 'bot-field';

export const NEEDS = {
  evenement: 'Événement',
  location: 'Location',
  achat: 'Achat',
  formation: 'Formation',
} as const;

export type Need = keyof typeof NEEDS;

export const FIELDS = [
  'besoin',
  'date',
  'lieu',
  'personnes',
  'societe',
  'nom',
  'email',
  'telephone',
  'message',
  'consentement',
] as const;

export type Field = (typeof FIELDS)[number];

export type DevisData = Record<Field, string>;

export type DevisResult =
  { ok: true; data: DevisData } | { ok: false; errors: Partial<Record<Field, string>> };

export const LIMITS = {
  nom: 100,
  societe: 150,
  lieu: 200,
  message: 5000,
  personnesMax: 100000,
} as const;

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PHONE_RE = /^\+?[0-9 ().-]{6,20}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Date du jour à Paris, au format AAAA-MM-JJ. */
export function todayInParis(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Paris',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

function isRealDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/**
 * Valide et normalise une soumission.
 * @param input champs bruts (FormData converti en objet)
 * @param now   date de référence (injectable pour les tests)
 */
export function validateDevis(input: Record<string, unknown>, now: Date = new Date()): DevisResult {
  const get = (k: Field) => (typeof input[k] === 'string' ? (input[k] as string).trim() : '');
  const data = Object.fromEntries(FIELDS.map((f) => [f, get(f)])) as DevisData;
  const errors: Partial<Record<Field, string>> = {};

  if (!(data.besoin in NEEDS)) errors.besoin = 'Choisissez le type de besoin.';

  if (data.date) {
    if (!isRealDate(data.date)) errors.date = 'Indiquez une date valide.';
    else if (data.date < todayInParis(now)) errors.date = 'La date ne peut pas être passée.';
  }

  if (data.lieu.length > LIMITS.lieu) errors.lieu = `${LIMITS.lieu} caractères maximum.`;

  if (data.personnes) {
    const n = Number(data.personnes);
    if (!Number.isInteger(n) || n < 1 || n > LIMITS.personnesMax)
      errors.personnes = 'Indiquez un nombre de personnes valide.';
  }

  if (data.societe.length > LIMITS.societe)
    errors.societe = `${LIMITS.societe} caractères maximum.`;

  if (data.nom.length < 2) errors.nom = 'Indiquez votre nom.';
  else if (data.nom.length > LIMITS.nom) errors.nom = `${LIMITS.nom} caractères maximum.`;

  if (!data.email) errors.email = 'Indiquez votre adresse e-mail.';
  else if (data.email.length > 254 || !EMAIL_RE.test(data.email))
    errors.email = 'Indiquez une adresse e-mail valide.';

  if (data.telephone && !PHONE_RE.test(data.telephone))
    errors.telephone = 'Indiquez un numéro de téléphone valide.';

  if (data.message.length > LIMITS.message)
    errors.message = `${LIMITS.message} caractères maximum.`;

  if (data.consentement !== 'oui')
    errors.consentement = 'Votre accord est nécessaire pour traiter la demande.';

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, data };
}

/** Le pot de miel est-il rempli ? (soumission de robot) */
export const isSpam = (input: Record<string, unknown>) =>
  typeof input[HONEYPOT] === 'string' && (input[HONEYPOT] as string).trim() !== '';
