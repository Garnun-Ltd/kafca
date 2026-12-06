/**
 * Tests du formulaire de contact : validation partagée, routage par objet
 * et fonction serveur Netlify. Exécution : npm test.
 */
import { afterEach, describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { SUBJECTS, contactFormName, validateContact } from '../src/lib/forms/contact.ts';
import handler from '../netlify/functions/contact.mts';

const valid = {
  objet: 'masterclass',
  nom: 'Camille Martin',
  email: 'camille@exemple.fr',
  telephone: '',
  message: 'Proposez-vous des ateliers pour une équipe ?',
  consentement: 'oui',
};

describe('validateContact', () => {
  it('accepte une demande complète', () => {
    const r = validateContact({ ...valid, nom: '  Camille  ' });
    assert.equal(r.ok, true);
    if (r.ok) assert.equal(r.data.nom, 'Camille');
  });

  it('refuse un objet inconnu, y compris une propriété héritée', () => {
    for (const objet of ['', 'toString', 'devis']) {
      const r = validateContact({ ...valid, objet });
      assert.equal(r.ok, false);
      if (!r.ok) assert.ok(r.errors.objet);
    }
  });

  it('exige nom, e-mail valide, message et consentement', () => {
    const r = validateContact({ objet: 'autre', email: 'faux', message: 'court' });
    assert.equal(r.ok, false);
    if (!r.ok)
      assert.deepEqual(Object.keys(r.errors).sort(), ['consentement', 'email', 'message', 'nom']);
  });

  it('vérifie le téléphone seulement s’il est renseigné', () => {
    assert.equal(validateContact({ ...valid, telephone: '01 23 45 67 89' }).ok, true);
    assert.equal(validateContact({ ...valid, telephone: 'abc' }).ok, false);
  });

  it('associe un formulaire Netlify distinct à chaque objet', () => {
    const names = Object.keys(SUBJECTS).map((s) => contactFormName(s as keyof typeof SUBJECTS));
    assert.deepEqual(names, [
      'contact-shop',
      'contact-bloc',
      'contact-masterclass',
      'contact-autre',
    ]);
  });
});

describe('fonction serveur /api/contact', () => {
  const post = (fields: Record<string, string>) =>
    handler(
      new Request('https://kafca.example/api/contact', {
        method: 'POST',
        body: new URLSearchParams(fields),
      }),
    );

  afterEach(() => mock.restoreAll());

  it('refuse les méthodes autres que POST', async () => {
    const res = await handler(new Request('https://kafca.example/api/contact'));
    assert.equal(res.status, 405);
  });

  it('route la demande vers le formulaire de son objet', async () => {
    const fetchMock = mock.method(globalThis, 'fetch', async () => new Response(''));
    const res = await post(valid);
    assert.equal(res.status, 303);
    assert.equal(res.headers.get('Location'), 'https://kafca.example/contact/merci/');
    const [, init] = fetchMock.mock.calls[0].arguments as [URL, RequestInit];
    const sent = new URLSearchParams(String(init.body));
    assert.equal(sent.get('form-name'), 'contact-masterclass');
    assert.equal(sent.get('objet'), 'masterclass');
    assert.equal(sent.get('message'), valid.message);
  });

  it('renvoie au formulaire en conservant l’objet', async () => {
    const fetchMock = mock.method(globalThis, 'fetch', async () => new Response(''));
    const res = await post({ ...valid, email: 'faux' });
    const location = new URL(res.headers.get('Location')!);
    assert.equal(location.pathname, '/contact/');
    assert.equal(location.searchParams.get('erreur'), 'email');
    assert.equal(location.searchParams.get('objet'), 'masterclass');
    assert.equal(fetchMock.mock.callCount(), 0);
  });

  it('ignore les robots (pot de miel rempli)', async () => {
    const fetchMock = mock.method(globalThis, 'fetch', async () => new Response(''));
    const res = await post({ ...valid, 'bot-field': 'spam' });
    assert.equal(res.headers.get('Location'), 'https://kafca.example/contact/merci/');
    assert.equal(fetchMock.mock.callCount(), 0);
  });

  it('signale une erreur d’envoi si Netlify Forms échoue', async () => {
    mock.method(globalThis, 'fetch', async () => new Response('', { status: 500 }));
    mock.method(console, 'error', () => {});
    const res = await post(valid);
    assert.equal(
      res.headers.get('Location'),
      'https://kafca.example/contact/?erreur=envoi&objet=masterclass#formulaire',
    );
  });
});
