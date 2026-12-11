import type { PhotoKey } from '@/data/photos';

/**
 * Réglages éditoriaux du SHOP.
 *
 * Collections de lancement (brief section 6), dans l'ordre d'affichage.
 * `handle` = identifiant de la collection dans Shopify ET segment d'URL
 * (/shop/<handle>/). TODO(client) : créer ces collections dans Shopify avec
 * exactement ces handles (Produits > Collections > « Modifier le référencement »).
 * Une collection absente de Shopify n'est simplement pas affichée.
 */
/**
 * `photo` : visuel éditorial de la tuile catégorie (registre src/data/photos.ts).
 * `tone` : couleur du bandeau de la tuile (bleu de marque ou sa teinte claire).
 */
export const launchCollections = [
  {
    handle: 'cafes',
    label: 'Cafés',
    photo: 'ministerio-pacamara-89',
    tone: 'bg-brand text-on-brand',
  },
  { handle: 'extraction-douce', label: 'Extraction douce', photo: 'v60', tone: 'bg-sky' },
  { handle: 'equipement', label: 'Équipement', photo: 'carafe', tone: 'bg-brand text-on-brand' },
  { handle: 'kits', label: 'Kits', photo: 'coffret-experience', tone: 'bg-sky' },
] as const satisfies readonly { handle: string; label: string; photo: PhotoKey; tone: string }[];

export const shopSettings = {
  /** Quantité maximale par ligne (contrôlée aussi côté serveur). */
  maxQuantity: 20,
  /** Mention sous le sous-total du panier (vraie quelle que soit la boutique). */
  checkoutNote: 'Livraison et éventuelles réductions calculées à l’étape de paiement.',
};
