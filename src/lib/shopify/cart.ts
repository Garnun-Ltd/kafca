/**
 * Opérations de panier côté SERVEUR (fonction Netlify /api/panier).
 *
 * Doc Shopify : l'identifiant de panier est de la forme `<token>?key=<secret>`
 * et la clé ne doit jamais être exposée côté client. Il est donc conservé
 * dans un cookie HttpOnly ; le navigateur ne reçoit que la vue CartView.
 *
 * TypeScript « effaçable » : importé tel quel par Node dans les tests.
 */
import { storefrontRequest, type ShopifyConfig } from './client.ts';
import { toCartView, type RawCart } from './normalize.ts';
import {
  CART_CREATE,
  CART_LINES_ADD,
  CART_LINES_REMOVE,
  CART_LINES_UPDATE,
  CART_QUERY,
} from './queries.ts';
import { EMPTY_CART, type CartView } from './types.ts';

export const CART_COOKIE = '__Host-kaffka-panier';
/** Durée de conservation du cookie (le panier Shopify peut expirer avant). */
export const CART_COOKIE_MAX_AGE = 60 * 60 * 24 * 14;
export const MAX_LINE_QUANTITY = 20;

const VARIANT_ID_RE = /^gid:\/\/shopify\/ProductVariant\/\d+$/;
const LINE_ID_RE = /^gid:\/\/shopify\/CartLine\/[^\s]{1,300}$/;

export type CartAction =
  | { action: 'add'; merchandiseId: string; quantity: number }
  | { action: 'update'; lineId: string; quantity: number }
  | { action: 'remove'; lineId: string };

/** Valide une action reçue du navigateur. Renvoie null si invalide. */
export function parseCartAction(input: unknown): CartAction | null {
  if (!input || typeof input !== 'object') return null;
  const o = input as Record<string, unknown>;
  const qty = o.quantity;
  const validQty = (min: number) =>
    typeof qty === 'number' && Number.isInteger(qty) && qty >= min && qty <= MAX_LINE_QUANTITY;
  switch (o.action) {
    case 'add':
      return typeof o.merchandiseId === 'string' &&
        VARIANT_ID_RE.test(o.merchandiseId) &&
        validQty(1)
        ? { action: 'add', merchandiseId: o.merchandiseId, quantity: qty as number }
        : null;
    case 'update':
      return typeof o.lineId === 'string' && LINE_ID_RE.test(o.lineId) && validQty(0)
        ? { action: 'update', lineId: o.lineId, quantity: qty as number }
        : null;
    case 'remove':
      return typeof o.lineId === 'string' && LINE_ID_RE.test(o.lineId)
        ? { action: 'remove', lineId: o.lineId }
        : null;
    default:
      return null;
  }
}

export interface CartUserError {
  field: string[] | null;
  message: string;
  code: string | null;
}

interface MutationResult {
  cart: RawCart | null;
  userErrors: CartUserError[];
  warnings: { code: string; message: string }[];
}

export interface CartOutcome {
  /** Identifiant complet (avec clé) à stocker dans le cookie ; null = effacer. */
  cartId: string | null;
  view: CartView;
  userErrors: CartUserError[];
  warnings: { code: string; message: string }[];
}

type Opts = { buyerIp?: string | null };

/** Lit le panier. Un panier introuvable ou expiré donne un panier vide. */
export async function readCart(
  config: ShopifyConfig,
  cartId: string | null,
  opts: Opts = {},
): Promise<CartOutcome> {
  if (!cartId) return { cartId: null, view: EMPTY_CART, userErrors: [], warnings: [] };
  const data = await storefrontRequest<{ cart: RawCart | null }>(
    config,
    CART_QUERY,
    { id: cartId },
    opts,
  );
  return data.cart
    ? { cartId: data.cart.id, view: toCartView(data.cart), userErrors: [], warnings: [] }
    : { cartId: null, view: EMPTY_CART, userErrors: [], warnings: [] };
}

const outcome = (r: MutationResult, previousId: string | null): CartOutcome => ({
  cartId: r.cart?.id ?? previousId,
  view: r.cart ? toCartView(r.cart) : EMPTY_CART,
  userErrors: r.userErrors,
  warnings: r.warnings,
});

/** Applique une action. Crée le panier si besoin (premier ajout, panier expiré). */
export async function applyCartAction(
  config: ShopifyConfig,
  cartId: string | null,
  action: CartAction,
  opts: Opts = {},
): Promise<CartOutcome> {
  // Vérifie que le panier existe encore (il peut avoir expiré côté Shopify).
  const current = await readCart(config, cartId, opts);

  if (action.action === 'add') {
    const lines = [{ merchandiseId: action.merchandiseId, quantity: action.quantity }];
    if (!current.cartId) {
      const d = await storefrontRequest<{ cartCreate: MutationResult }>(
        config,
        CART_CREATE,
        { lines },
        opts,
      );
      return outcome(d.cartCreate, null);
    }
    const d = await storefrontRequest<{ cartLinesAdd: MutationResult }>(
      config,
      CART_LINES_ADD,
      { cartId: current.cartId, lines },
      opts,
    );
    return outcome(d.cartLinesAdd, current.cartId);
  }

  if (!current.cartId) return current; // rien à modifier
  if (action.action === 'update' && action.quantity > 0) {
    const d = await storefrontRequest<{ cartLinesUpdate: MutationResult }>(
      config,
      CART_LINES_UPDATE,
      { cartId: current.cartId, lines: [{ id: action.lineId, quantity: action.quantity }] },
      opts,
    );
    return outcome(d.cartLinesUpdate, current.cartId);
  }
  const d = await storefrontRequest<{ cartLinesRemove: MutationResult }>(
    config,
    CART_LINES_REMOVE,
    { cartId: current.cartId, lineIds: [action.lineId] },
    opts,
  );
  return outcome(d.cartLinesRemove, current.cartId);
}

/* ----- Cookie ----- */

export function readCartCookie(header: string | null): string | null {
  if (!header) return null;
  for (const part of header.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === CART_COOKIE) {
      try {
        const value = decodeURIComponent(rest.join('='));
        return value.startsWith('gid://shopify/Cart/') ? value : null;
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function cartCookie(cartId: string | null): string {
  const base = `${CART_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax`;
  return cartId
    ? base.replace('=;', `=${encodeURIComponent(cartId)};`) + `; Max-Age=${CART_COOKIE_MAX_AGE}`
    : `${base}; Max-Age=0`;
}
