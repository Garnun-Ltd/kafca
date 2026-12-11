/**
 * Tiroir du panier : rendu, mises à jour, départ vers le checkout Shopify.
 * Toutes les opérations passent par /api/panier (l'identifiant du panier,
 * qui contient une clé secrète, reste côté serveur dans un cookie HttpOnly).
 *
 * Le nombre d'articles est mémorisé localement (sans donnée sensible) pour
 * afficher la pastille sans appeler le serveur à chaque page.
 */
import { formatMoney } from '@/lib/shopify/format';
import { isDefaultVariantTitle } from '@/lib/shopify/normalize';
import type { CartLineView, CartView } from '@/lib/shopify/types';

const COUNT_KEY = 'kaffka:panier:compte';
const MAX_QTY = 20;

const dialog = document.querySelector<HTMLDialogElement>('dialog[data-cart-drawer]');
if (dialog) {
  const $ = <T extends Element = HTMLElement>(sel: string) => dialog.querySelector<T>(sel)!;
  const list = $<HTMLUListElement>('[data-cart-lines]');
  const template = $<HTMLTemplateElement>('template[data-cart-line]');
  const empty = $('[data-cart-empty]');
  const loading = $('[data-cart-loading]');
  const footer = $('[data-cart-footer]');
  const subtotal = $('[data-cart-subtotal]');
  const checkout = $<HTMLButtonElement>('[data-cart-checkout]');
  const errorBox = $('[data-cart-error]');
  const status = $('[data-cart-status]');
  const openers = document.querySelectorAll<HTMLButtonElement>('[data-cart-open]');

  let paths: Promise<Record<string, string>> | undefined;
  const productPaths = () =>
    (paths ??= fetch('/shop/produits.json')
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({})));

  const track = (name: string) =>
    document.dispatchEvent(new CustomEvent('kaffka:track', { detail: name }));

  const setCount = (n: number) => {
    try {
      localStorage.setItem(COUNT_KEY, String(n));
    } catch {
      /* stockage indisponible */
    }
    document.querySelectorAll<HTMLElement>('[data-cart-count]').forEach((el) => {
      el.textContent = String(n);
      el.hidden = n === 0;
    });
    openers.forEach((b) =>
      b.setAttribute('aria-label', n > 0 ? `Panier, ${n} article${n > 1 ? 's' : ''}` : 'Panier'),
    );
  };

  const setError = (message: string) => (errorBox.textContent = message);
  const UNAVAILABLE = 'Le panier est momentanément indisponible. Réessayez dans quelques instants.';

  async function call(init?: RequestInit): Promise<CartView | null> {
    try {
      const res = await fetch('/api/panier', {
        credentials: 'same-origin',
        ...init,
        headers: init?.body ? { 'Content-Type': 'application/json' } : undefined,
      });
      const data = (await res.json().catch(() => null)) as {
        cart?: CartView;
        userErrors?: string[];
      } | null;
      if (!res.ok || !data?.cart) {
        setError(UNAVAILABLE);
        return null;
      }
      setError(data.userErrors?.length ? data.userErrors.join(' ') : '');
      return data.cart;
    } catch {
      setError(UNAVAILABLE);
      return null;
    }
  }

  const post = (body: object) => call({ method: 'POST', body: JSON.stringify(body) });

  async function render(cart: CartView) {
    setCount(cart.totalQuantity);
    const map = await productPaths();
    list.replaceChildren(...cart.lines.map((line) => renderLine(line, map)));
    empty.hidden = cart.lines.length > 0;
    footer.hidden = cart.lines.length === 0;
    subtotal.textContent = cart.subtotal ? formatMoney(cart.subtotal) : '';
    checkout.disabled = !cart.checkoutUrl;
  }

  function renderLine(line: CartLineView, map: Record<string, string>) {
    const node = template.content.firstElementChild!.cloneNode(true) as HTMLLIElement;
    const q = <T extends Element = HTMLElement>(sel: string) => node.querySelector<T>(sel)!;
    const link = q<HTMLAnchorElement>('[data-line-link]');
    link.textContent = line.productTitle;
    const href = map[line.productHandle];
    if (href) link.href = href;
    else link.removeAttribute('href');
    q('[data-line-variant]').textContent = isDefaultVariantTitle(line.variantTitle)
      ? ''
      : line.variantTitle;
    q('[data-line-unavailable]').hidden = line.availableForSale;
    q('[data-line-qty]').textContent = String(line.quantity);
    q('[data-line-total]').textContent = formatMoney(line.total);
    if (line.image) {
      const img = q<HTMLImageElement>('[data-line-image]');
      img.src = line.image.url;
      img.alt = '';
      img.hidden = false;
    }
    const minus = q<HTMLButtonElement>('[data-line-minus]');
    const plus = q<HTMLButtonElement>('[data-line-plus]');
    minus.setAttribute('aria-label', `Retirer un exemplaire de ${line.productTitle}`);
    plus.setAttribute('aria-label', `Ajouter un exemplaire de ${line.productTitle}`);
    plus.disabled = line.quantity >= MAX_QTY;
    const remove = q<HTMLButtonElement>('[data-line-remove]');
    remove.setAttribute('aria-label', `Retirer ${line.productTitle} du panier`);

    const update = async (quantity: number, message: string) => {
      node.setAttribute('aria-busy', 'true');
      const cart = await post(
        quantity > 0
          ? { action: 'update', lineId: line.id, quantity }
          : { action: 'remove', lineId: line.id },
      );
      if (cart) {
        await render(cart);
        status.textContent = message;
        // Le focus reste dans le tiroir après le rendu.
        $<HTMLElement>('[data-cart-close]').focus();
      } else node.removeAttribute('aria-busy');
    };
    minus.addEventListener('click', () =>
      update(line.quantity - 1, `Quantité mise à jour : ${line.quantity - 1}.`),
    );
    plus.addEventListener('click', () =>
      update(line.quantity + 1, `Quantité mise à jour : ${line.quantity + 1}.`),
    );
    remove.addEventListener('click', () => update(0, `${line.productTitle} retiré du panier.`));
    return node;
  }

  async function open() {
    if (!dialog!.open) dialog!.showModal();
    loading.hidden = false;
    const cart = await call();
    loading.hidden = true;
    if (cart) await render(cart);
  }

  openers.forEach((b) => {
    b.hidden = false;
    b.addEventListener('click', open);
  });
  $('[data-cart-close]').addEventListener('click', () => dialog.close());
  // Clic sur le fond : fermeture.
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });

  checkout.addEventListener('click', async () => {
    checkout.disabled = true;
    // URL de checkout redemandée au dernier moment (doc Shopify).
    const cart = await call();
    if (cart?.checkoutUrl) {
      track('begin_checkout');
      window.location.assign(cart.checkoutUrl);
    } else {
      checkout.disabled = false;
      if (cart) await render(cart);
    }
  });

  document.addEventListener('kaffka:cart-add', async (event) => {
    const { merchandiseId, quantity, onError } = (event as CustomEvent).detail as {
      merchandiseId: string;
      quantity: number;
      onError?: (m: string) => void;
    };
    const cart = await post({ action: 'add', merchandiseId, quantity });
    if (!cart) {
      onError?.(UNAVAILABLE);
      return;
    }
    track('add_to_cart');
    dialog.showModal();
    await render(cart);
    status.textContent = 'Article ajouté au panier.';
  });

  // Pastille : dernière valeur connue, sans appel serveur.
  let stored = 0;
  try {
    stored = Number(localStorage.getItem(COUNT_KEY)) || 0;
  } catch {
    /* stockage indisponible */
  }
  setCount(stored);
}
