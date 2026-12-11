/**
 * Ajout rapide depuis une carte produit (produit à variante unique).
 * Délègue au tiroir du panier via l'événement kaffka:cart-add, comme la
 * fiche produit. Sans tiroir (boutique fermée), le bouton n'est pas rendu.
 */
export function initQuickAdd() {
  document.addEventListener('click', (event) => {
    const button = (event.target as Element | null)?.closest<HTMLButtonElement>('[data-quick-add]');
    if (!button || button.disabled) return;
    const status = button.parentElement?.querySelector<HTMLElement>('[data-quick-status]');
    if (status) status.textContent = '';
    document.dispatchEvent(
      new CustomEvent('kaffka:cart-add', {
        detail: {
          merchandiseId: button.dataset.quickAdd,
          quantity: 1,
          onError: (message: string) => {
            if (status) status.textContent = message;
          },
        },
      }),
    );
  });
}
