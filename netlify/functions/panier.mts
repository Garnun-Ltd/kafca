/**
 * Panier Shopify (/api/panier), via l'API Cart de la Storefront API.
 *
 * - GET  : renvoie le panier (CartView, sans identifiant).
 * - POST : JSON { action: 'add' | 'update' | 'remove', ... } → panier mis à jour.
 *
 * L'identifiant du panier contient une clé secrète (doc Shopify) : il ne
 * quitte jamais le serveur et vit dans un cookie HttpOnly, Secure, SameSite=Lax.
 * Requêtes d'écriture : même origine exigée (Origin) et corps JSON uniquement.
 */
import { readShopifyConfig, ShopifyError } from '../../src/lib/shopify/client.ts';
import {
  applyCartAction,
  cartCookie,
  parseCartAction,
  readCart,
  readCartCookie,
  type CartOutcome,
} from '../../src/lib/shopify/cart.ts';

interface NetlifyContext {
  ip?: string;
}

const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
      ...headers,
    },
  });

const respond = (o: CartOutcome, previousId: string | null) =>
  json(
    200,
    {
      cart: o.view,
      userErrors: o.userErrors.map((e) => e.message),
      warnings: o.warnings.map((w) => w.message),
    },
    o.cartId !== previousId ? { 'Set-Cookie': cartCookie(o.cartId) } : {},
  );

export default async function handler(
  req: Request,
  context: NetlifyContext = {},
): Promise<Response> {
  let config;
  try {
    config = readShopifyConfig(process.env);
  } catch (e) {
    console.error('[panier] configuration Shopify invalide :', e);
    config = null;
  }
  if (!config) return json(503, { error: 'boutique-indisponible' });

  const cartId = readCartCookie(req.headers.get('cookie'));
  const opts = { buyerIp: context.ip ?? null };

  try {
    if (req.method === 'GET') return respond(await readCart(config, cartId, opts), cartId);

    if (req.method !== 'POST') return json(405, { error: 'methode' }, { Allow: 'GET, POST' });

    const origin = req.headers.get('origin');
    if (!origin || origin !== new URL(req.url).origin) return json(403, { error: 'origine' });
    if (!req.headers.get('content-type')?.startsWith('application/json'))
      return json(415, { error: 'format' });

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return json(400, { error: 'requete' });
    }
    const action = parseCartAction(body);
    if (!action) return json(400, { error: 'requete' });

    return respond(await applyCartAction(config, cartId, action, opts), cartId);
  } catch (e) {
    console.error('[panier]', e);
    const status = e instanceof ShopifyError ? 502 : 500;
    return json(status, { error: 'boutique-indisponible' });
  }
}

export const config = { path: '/api/panier' };
