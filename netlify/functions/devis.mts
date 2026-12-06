/**
 * Validation SERVEUR du formulaire de devis BLOC NOMADE.
 *
 * Le formulaire (déclaré à Netlify Forms dans le HTML statique) poste ici.
 * La fonction applique les mêmes règles que le navigateur
 * (src/lib/forms/devis.ts), puis transmet la soumission validée à
 * Netlify Forms. Sans JavaScript côté client, ce chemin fonctionne aussi.
 *
 * - Pot de miel rempli : on simule un succès, rien n'est transmis.
 * - Données invalides : retour au formulaire avec la liste des champs.
 * - Échec de transmission : retour au formulaire avec une erreur d'envoi.
 */
import {
  DEVIS_FORM_NAME,
  DEVIS_PAGE,
  DEVIS_THANKS,
  FIELDS,
  isSpam,
  validateDevis,
} from '../../src/lib/forms/devis.ts';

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
    return redirect(origin, `${DEVIS_PAGE}?erreur=envoi#formulaire`);
  }

  if (isSpam(input)) return redirect(origin, DEVIS_THANKS);

  const result = validateDevis(input);
  if (!result.ok) {
    const fields = Object.keys(result.errors).join(',');
    return redirect(origin, `${DEVIS_PAGE}?erreur=${encodeURIComponent(fields)}#formulaire`);
  }

  // Transmission à Netlify Forms (même déploiement que la requête).
  const body = new URLSearchParams({ 'form-name': DEVIS_FORM_NAME });
  for (const f of FIELDS) body.set(f, result.data[f]);
  try {
    const res = await fetch(new URL('/', origin), {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    if (!res.ok) throw new Error(`Netlify Forms a répondu ${res.status}`);
  } catch (error) {
    console.error('[devis] transmission impossible :', error);
    return redirect(origin, `${DEVIS_PAGE}?erreur=envoi#formulaire`);
  }

  return redirect(origin, DEVIS_THANKS);
}

export const config = { path: '/api/devis' };
