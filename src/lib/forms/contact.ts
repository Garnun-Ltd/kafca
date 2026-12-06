/**
 * Formulaire de contact — règles de validation UNIQUES, partagées par le
 * navigateur (src/components/forms/ContactForm.astro) et le serveur
 * (netlify/functions/contact.mts).
 *
 * Routage (brief section 6) : le champ « objet » choisit le formulaire
 * Netlify qui reçoit la demande (contact-shop, contact-bloc…). Chaque
 * formulaire peut avoir ses propres notifications dans Netlify.
 *
 * TypeScript « effaçable » uniquement : exécuté tel quel par Node (tests).
 */
import { EMAIL_RE, HONEYPOT, PHONE_RE } from './devis.ts';

export { HONEYPOT };

export const CONTACT_ENDPOINT = '/api/contact';
export const CONTACT_PAGE = '/contact/';
export const CONTACT_THANKS = '/contact/merci/';

export const SUBJECTS = {
  shop: 'Shop',
  bloc: 'Bloc Nomade',
  masterclass: 'Masterclass',
  autre: 'Autre',
} as const;

export type Subject = keyof typeof SUBJECTS;

/** Nom du formulaire Netlify qui reçoit une demande de cet objet. */
export const contactFormName = (subject: Subject) => `contact-${subject}`;

export const CONTACT_FIELDS = [
  'objet',
  'nom',
  'email',
  'telephone',
  'message',
  'consentement',
] as const;

export type ContactField = (typeof CONTACT_FIELDS)[number];

export type ContactData = Record<ContactField, string> & { objet: Subject };

export type ContactResult =
  { ok: true; data: ContactData } | { ok: false; errors: Partial<Record<ContactField, string>> };

export const CONTACT_LIMITS = { nom: 100, message: 5000, messageMin: 10 } as const;

export const isSubject = (value: unknown): value is Subject =>
  typeof value === 'string' && Object.hasOwn(SUBJECTS, value);

export function validateContact(input: Record<string, unknown>): ContactResult {
  const get = (k: ContactField) =>
    typeof input[k] === 'string' ? (input[k] as string).trim() : '';
  const data = Object.fromEntries(CONTACT_FIELDS.map((f) => [f, get(f)])) as Record<
    ContactField,
    string
  >;
  const errors: Partial<Record<ContactField, string>> = {};

  if (!isSubject(data.objet)) errors.objet = 'Choisissez l’objet de votre demande.';

  if (data.nom.length < 2) errors.nom = 'Indiquez votre nom.';
  else if (data.nom.length > CONTACT_LIMITS.nom)
    errors.nom = `${CONTACT_LIMITS.nom} caractères maximum.`;

  if (!data.email) errors.email = 'Indiquez votre adresse e-mail.';
  else if (data.email.length > 254 || !EMAIL_RE.test(data.email))
    errors.email = 'Indiquez une adresse e-mail valide.';

  if (data.telephone && !PHONE_RE.test(data.telephone))
    errors.telephone = 'Indiquez un numéro de téléphone valide.';

  if (data.message.length < CONTACT_LIMITS.messageMin)
    errors.message = 'Écrivez votre message (quelques mots au moins).';
  else if (data.message.length > CONTACT_LIMITS.message)
    errors.message = `${CONTACT_LIMITS.message} caractères maximum.`;

  if (data.consentement !== 'oui')
    errors.consentement = 'Votre accord est nécessaire pour traiter la demande.';

  return Object.keys(errors).length > 0
    ? { ok: false, errors }
    : { ok: true, data: data as ContactData };
}
