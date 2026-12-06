/**
 * Rubrique « Merch » de la page Bloc Nomade : visuels fournis par le client.
 *
 * Aucun prix, stock ni taille n'a été fourni : la rubrique montre les pièces
 * sans les vendre. Dès que les articles existent dans Shopify, renseigner
 * `shopUrl` (collection de la boutique) pour afficher le lien d'achat.
 *
 * TODO(client) : mise en vente du merch (articles Shopify, prix, tailles)
 * et droits d'utilisation des visuels.
 */
import type { PhotoKey } from './photos';

export interface MerchItem {
  photo: PhotoKey;
  label: string;
  /** Ratio d'affichage (classes Tailwind), proche de celui du visuel. */
  ratio: string;
  /** Emprise dans la grille de 12 colonnes (à partir de md). */
  span: string;
}

export const merch = {
  shopUrl: null as string | null,
  items: [
    {
      photo: 'merch-veste',
      label: 'Veste de travail',
      ratio: 'aspect-[3/2]',
      span: 'md:col-span-8',
    },
    {
      photo: 'merch-drink',
      label: 'Visuel « Drink »',
      ratio: 'aspect-[2/3]',
      span: 'md:col-span-4',
    },
    {
      photo: 'merch-embleme',
      label: 'Emblème Nomade Family',
      ratio: 'aspect-[2/3]',
      span: 'md:col-span-3',
    },
    {
      photo: 'merch-bring-life',
      label: 'Bring life on call',
      ratio: 'aspect-[2/3]',
      span: 'md:col-span-3',
    },
    { photo: 'merch-tshirt', label: 'T-shirt', ratio: 'aspect-[3/2]', span: 'md:col-span-6' },
  ] satisfies MerchItem[],
};
