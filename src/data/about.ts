/**
 * Page À propos — textes de travail tirés du cahier des charges
 * (sections 1, 3 et 6). À relire par le client.
 *
 * TODO(client) : histoire, fondateurs, valeurs et démarche de sourcing.
 * Tant que `story` est null, un bloc « à compléter » est affiché et la page
 * reste en noindex.
 */
import type { PhotoKey } from './photos';

export interface AboutPillar {
  title: string;
  text: string;
  photo?: PhotoKey;
}

export const about = {
  /** Histoire racontée par le client (paragraphes). null = à compléter. */
  story: null as string[] | null,

  /** Approche (cahier des charges, section 6). */
  pillars: [
    {
      title: 'Sélection',
      text: 'Des cafés de torréfacteurs choisis, dont Fèves Coffee et Ministerio del Café.',
      photo: 'ministerio-caturra-creme',
    },
    {
      title: 'Extraction',
      text: 'V60, Chemex et espresso : révéler chaque café.',
      photo: 'v60',
    },
    {
      title: 'Équipement',
      text: 'Drippers, carafes, filtres et kits pour préparer chez soi.',
      photo: 'carafe',
    },
    {
      title: 'Transmission',
      text: 'Ateliers, guides et un coffee shop mobile.',
      photo: 'barista-v60',
    },
  ] satisfies AboutPillar[],
};
