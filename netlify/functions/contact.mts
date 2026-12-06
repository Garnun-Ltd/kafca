/**
 * Validation SERVEUR du formulaire de contact, puis transmission à Netlify
 * Forms dans le formulaire correspondant à l'objet (contact-shop,
 * contact-bloc, contact-masterclass, contact-autre).
 *
 * - Pot de miel rempli : succès simulé, rien n'est transmis.
 * - Données invalides : retour au formulaire avec la liste des champs.
 * - Échec de transmission : retour au formulaire avec une erreur d'envoi.
 */
import { isSpam } from '../../src/lib/forms/devis.ts';
import {
  CONTACT_FIELDS,
  CONTACT_PAGE,
  CONTACT_THANKS,
  contactFormName,
  isSubject,
  validateContact,
} from '../../src/lib/forms/contact.ts';

const redirect = (origin: string, path: string) =>
  new Response(null, { status: 303, headers: { Location: new URL(path, origin).href } });

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return new Response('Méthode non autorisée', { status: 405, headers: { Allow: 'POST' } });
  }

  const origin = new URL(req.url).origin;
  let input: Record<string, string>;
  try {
    const form = await req.formData();
    input = Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));
  } catch {
    return redirect(origin, `${CONTACT_PAGE}?erreur=envoi#formulaire`);
  }

  if (isSpam(input)) return redirect(origin, CONTACT_THANKS);

  // L'objet est conservé au retour, pour ne pas le faire ressaisir.
  const back = (query: string) => {
    const objet = isSubject(input.objet) ? `&objet=${input.objet}` : '';
    return redirect(origin, `${CONTACT_PAGE}?${query}${objet}#formulaire`);
  };

  const result = validateContact(input);
  if (!result.ok) {
    return back(`erreur=${encodeURIComponent(Object.keys(result.errors).join(','))}`);
  }

  const body = new URLSearchParams({ 'form-name': contactFormName(result.data.objet) });
  for (const f of CONTACT_FIELDS) body.set(f, result.data[f]);
  try {
    const res = await fetch(new URL('/', origin), {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    if (!res.ok) throw new Error(`Netlify Forms a répondu ${res.status}`);
  } catch (error) {
    console.error('[contact] transmission impossible :', error);
    return back('erreur=envoi');
  }

  return redirect(origin, CONTACT_THANKS);
}

export const config = { path: '/api/contact' };
