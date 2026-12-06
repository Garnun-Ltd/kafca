/**
 * Réglages éditoriaux du SHOP.
 *
 * Collections de lancement (brief section 6), dans l'ordre d'affichage.
 * `handle` = identifiant de la collection dans Shopify ET segment d'URL
 * (/shop/<handle>/). TODO(client) : créer ces collections dans Shopify avec
 * exactement ces handles (Produits > Collections > « Modifier le référencement »).
 * Une collection absente de Shopify n'est simplement pas affichée.
 */
export const launchCollections = [
  { handle: 'cafes', label: 'Cafés' },
  { handle: 'extraction-douce', label: 'Extraction douce' },
  { handle: 'equipement', label: 'Équipement' },
  { handle: 'kits', label: 'Kits' },
] as const;

export const shopSettings = {
  /** Quantité maximale par ligne (contrôlée aussi côté serveur). */
  maxQuantity: 20,
  /** Mention sous le sous-total du panier (vraie quelle que soit la boutique). */
  checkoutNote: 'Livraison et éventuelles réductions calculées à l’étape de paiement.',
};
