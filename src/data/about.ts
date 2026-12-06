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
      text: 'Des cafés de spécialité choisis auprès de torréfacteurs, dont Fèves Coffee et Ministerio del Café, en grains et en formats adaptés à l’espresso comme au filtre.',
      photo: 'ministerio-caturra-creme',
    },
    {
      title: 'Extraction',
      text: 'Les méthodes douces, V60 et Chemex, et l’espresso : comprendre ce qui se passe dans la tasse pour révéler chaque café.',
      photo: 'v60',
    },
    {
      title: 'Équipement',
      text: 'Le matériel pour bien préparer chez soi : drippers, carafes, filtres et accessoires, réunis aussi en kits pour bien commencer.',
      photo: 'carafe',
    },
    {
      title: 'Transmission',
      text: 'Des ateliers et des guides pour apprendre les gestes, et un coffee shop mobile qui fait vivre le café là où l’on se réunit.',
      photo: 'barista-v60',
    },
  ] satisfies AboutPillar[],
};
