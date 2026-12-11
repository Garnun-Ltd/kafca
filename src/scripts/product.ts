/**
 * Fiche produit : prix et disponibilité à jour, sélection de variante,
 * ajout au panier (délégué au tiroir via l'événement kaffka:cart-add).
 */
import { formatMoney } from '@/lib/shopify/format';
import type { Money } from '@/lib/shopify/types';

interface VariantState {
  id: string;
  availableForSale: boolean;
  price: Money;
  compareAtPrice: Money | null;
}

const form = document.querySelector<HTMLFormElement>('form[data-product-form]');
if (form) {
  const handle = form.dataset.handle!;
  const variants: VariantState[] = JSON.parse(
    form.querySelector('script[data-variants]')?.textContent ?? '[]',
  );
  const priceEl = form.querySelector<HTMLElement>('[data-price]')!;
  const button = form.querySelector<HTMLButtonElement>('[data-add-button]')!;
  const label = form.querySelector<HTMLElement>('[data-add-label]')!;
  const status = form.querySelector<HTMLElement>('[data-product-status]')!;
  const quantity = form.querySelector<HTMLInputElement>('input[name="quantite"]')!;

  const selectedId = () =>
    form.querySelector<HTMLInputElement>(
      'input[data-variant-input]:checked, input[type="hidden"][data-variant-input]',
    )?.value;

  const render = () => {
    const v = variants.find((x) => x.id === selectedId());
    priceEl.textContent = v ? formatMoney(v.price) : '';
    if (v?.compareAtPrice && v.compareAtPrice.amount > v.price.amount) {
      const s = document.createElement('s');
      s.className = 'text-ink-muted ml-3 text-xl';
      s.textContent = formatMoney(v.compareAtPrice);
      priceEl.append(s);
    }
    const ok = Boolean(v?.availableForSale);
    button.disabled = !ok;
    label.textContent = ok ? 'Ajouter au panier' : 'Épuisé';
  };

  /** Applique les données fraîches de Shopify (prix, stock). */
  const refresh = async () => {
    try {
      const res = await fetch(`/api/produit?handle=${encodeURIComponent(handle)}`);
      if (!res.ok) return; // on garde les données du build
      const data = (await res.json()) as { variants: VariantState[] };
      for (const fresh of data.variants) {
        const v = variants.find((x) => x.id === fresh.id);
        if (!v) continue;
        Object.assign(v, fresh);
        const input = form.querySelector<HTMLInputElement>(
          `input[data-variant-input][value="${CSS.escape(v.id)}"]`,
        );
        if (input && input.type === 'radio') input.disabled = !v.availableForSale;
        const cell = form.querySelector<HTMLElement>(`[data-variant-price="${CSS.escape(v.id)}"]`);
        if (cell) cell.textContent = v.availableForSale ? formatMoney(v.price) : 'Épuisé';
      }
      // Variante choisie devenue indisponible : on passe à la première disponible.
      const current = variants.find((x) => x.id === selectedId());
      if (current && !current.availableForSale) {
        const next = variants.find((x) => x.availableForSale);
        const input = next
          ? form.querySelector<HTMLInputElement>(`input[value="${CSS.escape(next.id)}"]`)
          : null;
        if (input) input.checked = true;
      }
    } catch {
      // Réseau indisponible : les données du build restent affichées.
    }
    render();
  };

  form.addEventListener('change', render);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const id = selectedId();
    const qty = Math.min(
      Math.max(Math.trunc(Number(quantity.value) || 1), 1),
      Number(quantity.max),
    );
    if (!id || button.disabled) return;
    status.textContent = '';
    document.dispatchEvent(
      new CustomEvent('kaffka:cart-add', {
        detail: {
          merchandiseId: id,
          quantity: qty,
          onError: (m: string) => (status.textContent = m),
        },
      }),
    );
  });

  render();
  if (form.dataset.live === 'true') void refresh();
}
