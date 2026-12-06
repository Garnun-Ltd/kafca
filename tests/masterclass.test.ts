/**
 * Tests des fonctions pures MASTERCLASS. Exécution : npm test.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  filterUpcoming,
  formatDay,
  formatDuration,
  formatPlace,
  formatPrice,
  formatTime,
} from '../src/lib/masterclass-format.ts';

describe('filterUpcoming', () => {
  const now = new Date('2027-03-14T11:00:00+01:00');
  const sessions = [
    { start: '2027-04-11T14:00:00+02:00' },
    { start: '2027-03-01T10:00:00+01:00', end: '2027-03-01T12:00:00+01:00' },
    { start: '2027-03-14T10:00:00+01:00', end: '2027-03-14T12:00:00+01:00' },
  ];

  it('écarte les sessions terminées et trie par date', () => {
    assert.deepEqual(
      filterUpcoming(sessions, now).map((s) => s.start),
      ['2027-03-14T10:00:00+01:00', '2027-04-11T14:00:00+02:00'],
    );
  });

  it('garde une session en cours jusqu’à sa fin', () => {
    assert.equal(filterUpcoming(sessions, new Date('2027-03-14T11:59:00+01:00')).length, 2);
    assert.equal(filterUpcoming(sessions, new Date('2027-03-14T12:01:00+01:00')).length, 1);
  });

  it('renvoie une liste vide sans session', () => {
    assert.deepEqual(filterUpcoming([], now), []);
  });
});

describe('formats', () => {
  it('formate les durées', () => {
    assert.equal(formatDuration(45), '45 min');
    assert.equal(formatDuration(120), '2 h');
    assert.equal(formatDuration(150), '2 h 30');
    assert.equal(formatDuration(65), '1 h 05');
  });

  it('formate les prix en euros', () => {
    assert.equal(formatPrice(50).replace(/\s/g, ' '), '50 €');
    assert.equal(formatPrice(49.5).replace(/\s/g, ' '), '49,50 €');
  });

  it('affiche dates et heures à l’heure de Paris', () => {
    // 9 h UTC en été = 11 h à Paris.
    assert.equal(formatTime('2027-07-01T09:00:00Z'), '11 h 00');
    assert.equal(formatDay('2027-07-01T23:30:00Z'), 'vendredi 2 juillet 2027');
  });

  it('compose une adresse sans champ vide', () => {
    assert.equal(formatPlace({ name: 'Atelier', addressLocality: 'Paris' }), 'Atelier, Paris');
    assert.equal(
      formatPlace({
        name: 'A',
        streetAddress: '1 rue X',
        postalCode: '75011',
        addressLocality: 'Paris',
      }),
      'A, 1 rue X, 75011 Paris',
    );
  });
});
