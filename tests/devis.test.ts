/**
 * Tests du formulaire de devis : règles de validation partagées et
 * fonction serveur Netlify. Exécution : npm test (node --test, TypeScript natif).
 */
import { afterEach, describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { todayInParis, validateDevis, isSpam } from '../src/lib/forms/devis.ts';
import handler from '../netlify/functions/devis.mts';

const NOW = new Date('2026-12-06T10:00:00Z');

const valid = {
  besoin: 'evenement',
  date: '2027-03-15',
  lieu: 'Paris 11e',
  personnes: '120',
  societe: 'Exemple SAS',
  nom: 'Camille Martin',
  email: 'camille@exemple.fr',
  telephone: '+33 6 12 34 56 78',
  message: 'Lancement de produit.',
  consentement: 'oui',
};

describe('validateDevis', () => {
  it('accepte une demande complète et nettoie les espaces', () => {
    const r = validateDevis({ ...valid, nom: '  Camille Martin  ' }, NOW);
    assert.equal(r.ok, true);
    if (r.ok) assert.equal(r.data.nom, 'Camille Martin');
  });

  it('accepte une demande minimale (besoin, nom, e-mail, consentement)', () => {
    const r = validateDevis(
      { besoin: 'formation', nom: 'Lou', email: 'lou@exemple.fr', consentement: 'oui' },
      NOW,
    );
    assert.equal(r.ok, true);
  });

  it('refuse une demande vide avec les champs obligatoires en erreur', () => {
    const r = validateDevis({}, NOW);
    assert.equal(r.ok, false);
    if (!r.ok)
      assert.deepEqual(Object.keys(r.errors).sort(), ['besoin', 'consentement', 'email', 'nom']);
  });

  it('refuse un type de besoin inconnu', () => {
    const r = validateDevis({ ...valid, besoin: 'autre' }, NOW);
    assert.ok(!r.ok && r.errors.besoin);
  });

  it('refuse une date passée ou impossible, accepte aujourd’hui', () => {
    assert.ok(!validateDevis({ ...valid, date: '2026-12-05' }, NOW).ok);
    assert.ok(!validateDevis({ ...valid, date: '2027-02-30' }, NOW).ok);
    assert.ok(!validateDevis({ ...valid, date: '15/03/2027' }, NOW).ok);
    assert.ok(validateDevis({ ...valid, date: todayInParis(NOW) }, NOW).ok);
  });

  it('calcule « aujourd’hui » à l’heure de Paris', () => {
    // 23 h 30 UTC le 31/12 = 0 h 30 le 01/01 à Paris.
    assert.equal(todayInParis(new Date('2026-12-31T23:30:00Z')), '2027-01-01');
  });

  it('refuse un nombre de personnes non entier ou hors bornes', () => {
    for (const personnes of ['0', '-3', '2.5', 'beaucoup', '100001'])
      assert.ok(!validateDevis({ ...valid, personnes }, NOW).ok, personnes);
  });

  it('refuse un e-mail ou un téléphone invalide', () => {
    assert.ok(!validateDevis({ ...valid, email: 'camille@' }, NOW).ok);
    assert.ok(!validateDevis({ ...valid, telephone: 'abc' }, NOW).ok);
  });

  it('exige le consentement RGPD explicite', () => {
    assert.ok(!validateDevis({ ...valid, consentement: '' }, NOW).ok);
    assert.ok(!validateDevis({ ...valid, consentement: 'on' }, NOW).ok);
  });

  it('refuse les textes trop longs', () => {
    assert.ok(!validateDevis({ ...valid, message: 'x'.repeat(5001) }, NOW).ok);
  });

  it('détecte le pot de miel', () => {
    assert.equal(isSpam({ 'bot-field': 'http://spam' }), true);
    assert.equal(isSpam({ 'bot-field': '' }), false);
  });
});

describe('fonction serveur /api/devis', () => {
  const post = (fields: Record<string, string>) =>
    handler(
      new Request('https://kaffka.example/api/devis', {
        method: 'POST',
        body: new URLSearchParams(fields),
      }),
    );

  afterEach(() => mock.restoreAll());

  it('refuse les méthodes autres que POST', async () => {
    const res = await handler(new Request('https://kaffka.example/api/devis'));
    assert.equal(res.status, 405);
  });

  it('transmet une demande valide à Netlify Forms puis redirige vers la confirmation', async () => {
    const fetchMock = mock.method(
      globalThis,
      'fetch',
      async () => new Response('', { status: 200 }),
    );
    const res = await post({ ...valid, date: '2099-01-01' });

    assert.equal(res.status, 303);
    assert.equal(res.headers.get('Location'), 'https://kaffka.example/bloc-nomade/devis/merci/');
    assert.equal(fetchMock.mock.callCount(), 1);
    const [url, init] = fetchMock.mock.calls[0].arguments as [URL, RequestInit];
    assert.equal(String(url), 'https://kaffka.example/');
    const sent = new URLSearchParams(String(init.body));
    assert.equal(sent.get('form-name'), 'devis');
    assert.equal(sent.get('email'), valid.email);
    assert.equal(sent.get('bot-field'), null);
  });

  it('renvoie au formulaire avec les champs en erreur, sans rien transmettre', async () => {
    const fetchMock = mock.method(globalThis, 'fetch', async () => new Response(''));
    const res = await post({ ...valid, email: 'faux', consentement: '' });

    assert.equal(res.status, 303);
    const location = new URL(res.headers.get('Location')!);
    assert.equal(location.pathname, '/bloc-nomade/devis/');
    assert.deepEqual(location.searchParams.get('erreur')!.split(',').sort(), [
      'consentement',
      'email',
    ]);
    assert.equal(fetchMock.mock.callCount(), 0);
  });

  it('ignore silencieusement les robots (pot de miel rempli)', async () => {
    const fetchMock = mock.method(globalThis, 'fetch', async () => new Response(''));
    const res = await post({ ...valid, date: '2099-01-01', 'bot-field': 'spam' });
    assert.equal(res.headers.get('Location'), 'https://kaffka.example/bloc-nomade/devis/merci/');
    assert.equal(fetchMock.mock.callCount(), 0);
  });

  it('signale une erreur d’envoi si Netlify Forms échoue', async () => {
    mock.method(globalThis, 'fetch', async () => new Response('', { status: 500 }));
    mock.method(console, 'error', () => {});
    const res = await post({ ...valid, date: '2099-01-01' });
    assert.equal(
      res.headers.get('Location'),
      'https://kaffka.example/bloc-nomade/devis/?erreur=envoi#formulaire',
    );
  });
});
