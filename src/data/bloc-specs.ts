/**
 * Fiche technique du module BLOC NOMADE — source unique.
 *
 * Une seule configuration de référence (brief section 6 : ne pas mélanger
 * anciennes et nouvelles configurations). Toutes les valeurs sont
 * TODO(client) tant qu'elles ne sont pas confirmées : une valeur `null`
 * n'est jamais affichée.
 */

export interface BlocSpec {
  label: string;
  /** null = non confirmé, le champ n'est pas affiché. */
  value: string | null;
}

export const blocSpecs = {
  /**
   * Promesse de référence du cahier des charges, NON CONFIRMÉE.
   * Reste désactivée tant que le client n'a pas validé les performances.
   */
  showTurnkeyPromise: false,
  turnkeyPromise: {
    title: 'Un coffee shop clé en main qui s’installe partout en 30 minutes.',
    points: ['Une prise de courant.', 'Pas de plomberie.', 'Pas de travaux.'],
  },

  specs: [
    { label: 'Machine espresso', value: null }, // TODO(client)
    { label: 'Moulin', value: null }, // TODO(client)
    { label: 'Gestion de l’eau', value: null }, // TODO(client) : réservoirs, filtration, pompe, évacuation, autonomie
    { label: 'Électricité', value: null }, // TODO(client) : puissance requise
    { label: 'Dimensions', value: null }, // TODO(client)
    { label: 'Poids', value: null }, // TODO(client)
    { label: 'Mobilité', value: null }, // TODO(client)
    { label: 'Temps d’installation', value: null }, // TODO(client) : temps réel mesuré
    { label: 'Équipements intégrés', value: null }, // TODO(client) : rinçage, bac, égouttoir, réfrigération…
  ] satisfies BlocSpec[],
};

/** Champs confirmés uniquement. */
export const confirmedSpecs = () => blocSpecs.specs.filter((s) => s.value !== null);
