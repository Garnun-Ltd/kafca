/**
 * Fiche technique du module BLOC NOMADE — source unique.
 *
 * Une seule configuration de référence (ne pas mélanger anciennes et
 * nouvelles configurations). Toutes les valeurs sont TODO(client) tant
 * qu'elles ne sont pas confirmées : une valeur `null` n'est jamais affichée.
 *
 * Rempli et branché à l'affichage en phase 1.
 */

export interface BlocSpec {
  label: string;
  /** null = non confirmé, le champ n'est pas affiché. */
  value: string | null;
}

export const blocSpecs = {
  /** Promesse « clé en main, 30 minutes… » non confirmée : désactivée. */
  showTurnkeyPromise: false,

  specs: [
    { label: 'Machine espresso', value: null }, // TODO(client)
    { label: 'Moulin', value: null }, // TODO(client)
    { label: 'Gestion de l’eau', value: null }, // TODO(client)
    { label: 'Électricité', value: null }, // TODO(client)
    { label: 'Dimensions', value: null }, // TODO(client)
    { label: 'Poids', value: null }, // TODO(client)
    { label: 'Temps d’installation', value: null }, // TODO(client)
  ] satisfies BlocSpec[],
};

/** Champs confirmés uniquement. */
export const confirmedSpecs = () => blocSpecs.specs.filter((s) => s.value !== null);
