/**
 * Tests Shopify : configuration, normalisation, panier (serveur), fonctions
 * Netlify /api/panier, /api/produit et webhook. fetch est simulé : aucun
 * appel réseau. Exécution : npm test.
 */
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import {
  readShopifyConfig,
  storefrontEndpoint,
  storefrontHeaders,
  type ShopifyConfig,
} from '../src/lib/shopify/client.ts';
import {
  toCartView,
  toImage,
  toProduct,
  type RawCart,
  type RawProduct,
} from '../src/lib/shopify/normalize.ts';
import {
  CART_COOKIE,
  applyCartAction,
  cartCookie,
  parseCartAction,
  readCartCookie,
} from '../src/lib/shopify/cart.ts';
import { excerpt, formatMoney, hasPriceRange, lowestPrice } from '../src/lib/shopify/format.ts';
import panier from '../netlify/functions/panier.mts';
import produit from '../netlify/functions/produit.mts';
import webhook, { verifyShopifyHmac } from '../netlify/functions/shopify-webhook.mts';

const CONFIG: ShopifyConfig = {
  domain: 'boutique-test.myshopify.com',
  apiVersion: '2026-10',
  privateToken: 'prive',
  publicToken: 'public',
};
const CART_ID = 'gid://shopify/Cart/abc123?key=secret456';
const VARIANT = 'gid://shopify/ProductVariant/42';
const LINE = 'gid://shopify/CartLine/l1?cart=abc123';

const rawCart = (quantity = 1): RawCart => ({
  id: CART_ID,
  checkoutUrl: 'https://boutique-test.myshopify.com/cart/c/abc123',
  totalQuantity: quantity,
  cost: { subtotalAmount: { amount: String(12.5 * quantity), currencyCode: 'EUR' } },
  lines: {
    nodes: [
      {
        id: LINE,
        quantity,
        cost: { totalAmount: { amount: String(12.5 * quantity), currencyCode: 'EUR' } },
        merchandise: {
          id: VARIANT,
          title: '250 g / Grains',
          availableForSale: true,
          image: { altText: '', url: 'https://cdn.shopify.com/x.webp' },
          product: { title: 'Café test', handle: 'cafe-test' },
        },
      },
    ],
  },
});

const gql = (data: unknown) =>
  new Response(JSON.stringify({ data }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });

/** fetch simulé : répond selon le nom de l'opération GraphQL. */
function mockShopify(handlers: Record<string, (vars: Record<string, unknown>) => unknown>) {
  return mock.method(globalThis, 'fetch', async (_url: string, init: RequestInit) => {
    const { query, variables } = JSON.parse(String(init.body));
    const op = /(?:query|mutation)\s+(\w+)/.exec(query)![1];
    const h = handlers[op];
    if (!h) throw new Error(`opération non simulée : ${op}`);
    return gql(h(variables));
  });
}

describe('configuration Shopify', () => {
  it('renvoie null sans domaine (boutique non branchée)', () => {
    assert.equal(readShopifyConfig({}), null);
  });

  it('exige une version d’API stable au format AAAA-MM', () => {
    assert.throws(() => readShopifyConfig({ PUBLIC_SHOPIFY_STORE_DOMAIN: 'a.myshopify.com' }));
    assert.throws(() =>
      readShopifyConfig({
        PUBLIC_SHOPIFY_STORE_DOMAIN: 'a.myshopify.com',
        SHOPIFY_API_VERSION: 'unstable',
      }),
    );
    const c = readShopifyConfig({
      PUBLIC_SHOPIFY_STORE_DOMAIN: 'https://a.myshopify.com/',
      SHOPIFY_API_VERSION: '2026-10',
    });
    assert.equal(c?.domain, 'a.myshopify.com');
    assert.equal(storefrontEndpoint(c!), 'https://a.myshopify.com/api/2026-10/graphql.json');
  });

  it('utilise le jeton privé côté serveur, avec l’IP de l’acheteur', () => {
    const h = storefrontHeaders(CONFIG, '203.0.113.7');
    assert.equal(h['Shopify-Storefront-Private-Token'], 'prive');
    assert.equal(h['Shopify-Storefront-Buyer-IP'], '203.0.113.7');
    assert.equal(h['X-Shopify-Storefront-Access-Token'], undefined);
  });

  it('se replie sur le jeton public, puis sur l’accès sans jeton', () => {
    assert.equal(
      storefrontHeaders({ ...CONFIG, privateToken: null })['X-Shopify-Storefront-Access-Token'],
      'public',
    );
    const none = storefrontHeaders({ ...CONFIG, privateToken: null, publicToken: null });
    assert.deepEqual(Object.keys(none), ['Content-Type']);
  });
});

describe('normalisation', () => {
  const raw: RawProduct = {
    id: 'gid://shopify/Product/1',
    handle: 'cafe-test',
    title: 'Café test',
    vendor: 'KAFFKA',
    productType: 'Café',
    description: 'Un café.',
    descriptionHtml: '<p>Un café.</p>',
    availableForSale: true,
    seo: { title: '', description: null },
    options: [{ name: 'Format', optionValues: [{ name: '250 g' }, { name: '1 kg' }] }],
    images: {
      nodes: [
        { altText: ' ', width: 900, height: 1200, w400: 'u400', w800: 'u800', w1200: 'u1200' },
      ],
    },
    variants: {
      nodes: [
        {
          id: 'v1',
          title: '250 g',
          sku: '',
          availableForSale: false,
          price: { amount: '9.9', currencyCode: 'EUR' },
          compareAtPrice: null,
          selectedOptions: [],
        },
        {
          id: 'v2',
          title: '1 kg',
          sku: 'K1',
          availableForSale: true,
          price: { amount: '30.0', currencyCode: 'EUR' },
          compareAtPrice: null,
          selectedOptions: [],
        },
      ],
    },
  };

  it('convertit un produit (prix numériques, textes vides → null)', () => {
    const p = toProduct(raw);
    assert.equal(p.variants[0].price.amount, 9.9);
    assert.equal(p.seoTitle, null);
    assert.equal(p.variants[0].sku, null);
    assert.equal(p.images[0].altText, null);
    assert.deepEqual(p.options, [{ name: 'Format', values: ['250 g', '1 kg'] }]);
  });

  it('n’annonce pas de déclinaison d’image plus large que l’original', () => {
    const img = toImage(raw.images.nodes[0]);
    assert.deepEqual(
      img.srcset.map((s) => s.width),
      [400, 800],
    );
    assert.equal(img.url, 'u800');
  });

  it('calcule le prix « à partir de » sur les variantes disponibles', () => {
    const p = toProduct(raw);
    assert.equal(lowestPrice(p)?.amount, 30);
    assert.equal(hasPriceRange(p), true);
    assert.equal(formatMoney({ amount: 9.9, currencyCode: 'EUR' }).replace(/\s/g, ' '), '9,90 €');
  });

  it('n’expose jamais l’identifiant du panier (clé secrète)', () => {
    const view = toCartView(rawCart(2));
    assert.ok(!JSON.stringify(view).includes('secret456'));
    assert.equal(view.totalQuantity, 2);
    assert.equal(view.lines[0].image?.altText, null);
  });

  it('coupe un extrait sur un mot', () => {
    const e = excerpt('mot '.repeat(80), 155);
    assert.ok(e.length <= 155 && e.endsWith('…'));
  });
});

describe('actions de panier', () => {
  it('valide les actions reçues du navigateur', () => {
    assert.deepEqual(parseCartAction({ action: 'add', merchandiseId: VARIANT, quantity: 2 }), {
      action: 'add',
      merchandiseId: VARIANT,
      quantity: 2,
    });
    assert.equal(
      parseCartAction({ action: 'add', merchandiseId: 'gid://shopify/Product/1', quantity: 1 }),
      null,
    );
    assert.equal(parseCartAction({ action: 'add', merchandiseId: VARIANT, quantity: 0 }), null);
    assert.equal(parseCartAction({ action: 'add', merchandiseId: VARIANT, quantity: 21 }), null);
    assert.equal(parseCartAction({ action: 'update', lineId: LINE, quantity: 1.5 }), null);
    assert.ok(parseCartAction({ action: 'remove', lineId: LINE }));
    assert.equal(parseCartAction({ action: 'vider' }), null);
  });

  it('lit et écrit le cookie HttpOnly du panier', () => {
    const set = cartCookie(CART_ID);
    assert.match(set, /HttpOnly/);
    assert.match(set, /Secure/);
    assert.match(set, /SameSite=Lax/);
    const value = set.split(';')[0];
    assert.equal(readCartCookie(`autre=1; ${value}`), CART_ID);
    assert.equal(readCartCookie(`${CART_COOKIE}=nimportequoi`), null);
    assert.match(cartCookie(null), /Max-Age=0/);
  });
});

describe('fonction /api/panier', () => {
  const ENV = {
    PUBLIC_SHOPIFY_STORE_DOMAIN: 'boutique-test.myshopify.com',
    SHOPIFY_API_VERSION: '2026-10',
    SHOPIFY_STOREFRONT_PRIVATE_TOKEN: 'prive',
  };
  beforeEach(() => Object.assign(process.env, ENV));
  afterEach(() => {
    mock.restoreAll();
    for (const k of Object.keys(ENV)) delete process.env[k];
  });

  const post = (body: unknown, headers: Record<string, string> = {}) =>
    panier(
      new Request('https://kaffka.example/api/panier', {
        method: 'POST',
        headers: {
          Origin: 'https://kaffka.example',
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify(body),
      }),
      { ip: '203.0.113.7' },
    );

  it('crée le panier au premier ajout et pose le cookie', async () => {
    const f = mockShopify({
      CartCreate: () => ({ cartCreate: { cart: rawCart(), userErrors: [], warnings: [] } }),
    });
    const res = await post({ action: 'add', merchandiseId: VARIANT, quantity: 1 });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('Set-Cookie')!, /HttpOnly/);
    const body = await res.json();
    assert.equal(body.cart.totalQuantity, 1);
    assert.ok(!JSON.stringify(body).includes('secret456'));
    const init = f.mock.calls[0].arguments[1] as RequestInit;
    assert.equal(
      (init.headers as Record<string, string>)['Shopify-Storefront-Buyer-IP'],
      '203.0.113.7',
    );
  });

  it('ajoute au panier existant sans reposer le cookie', async () => {
    mockShopify({
      Cart: () => ({ cart: rawCart(1) }),
      CartLinesAdd: (v) => {
        assert.equal(v.cartId, CART_ID);
        return { cartLinesAdd: { cart: rawCart(2), userErrors: [], warnings: [] } };
      },
    });
    const res = await post(
      { action: 'add', merchandiseId: VARIANT, quantity: 1 },
      { Cookie: cartCookie(CART_ID).split(';')[0] },
    );
    assert.equal((await res.json()).cart.totalQuantity, 2);
    assert.equal(res.headers.get('Set-Cookie'), null);
  });

  it('recrée un panier expiré', async () => {
    mockShopify({
      Cart: () => ({ cart: null }),
      CartCreate: () => ({ cartCreate: { cart: rawCart(), userErrors: [], warnings: [] } }),
    });
    const res = await post(
      { action: 'add', merchandiseId: VARIANT, quantity: 1 },
      { Cookie: cartCookie('gid://shopify/Cart/expire?key=x').split(';')[0] },
    );
    assert.match(res.headers.get('Set-Cookie')!, /abc123/);
  });

  it('retire une ligne quand la quantité passe à 0', async () => {
    mockShopify({
      Cart: () => ({ cart: rawCart(1) }),
      CartLinesRemove: (v) => {
        assert.deepEqual(v.lineIds, [LINE]);
        return {
          cartLinesRemove: {
            cart: { ...rawCart(0), lines: { nodes: [] } },
            userErrors: [],
            warnings: [],
          },
        };
      },
    });
    const res = await post(
      { action: 'update', lineId: LINE, quantity: 0 },
      { Cookie: cartCookie(CART_ID).split(';')[0] },
    );
    const body = await res.json();
    assert.equal(body.cart.lines.length, 0);
    assert.equal(body.cart.checkoutUrl, null);
  });

  it('transmet les erreurs Shopify (stock insuffisant…)', async () => {
    mockShopify({
      Cart: () => ({ cart: rawCart(1) }),
      CartLinesAdd: () => ({
        cartLinesAdd: {
          cart: rawCart(1),
          userErrors: [{ field: null, message: 'Stock insuffisant', code: 'X' }],
          warnings: [],
        },
      }),
    });
    const res = await post(
      { action: 'add', merchandiseId: VARIANT, quantity: 5 },
      { Cookie: cartCookie(CART_ID).split(';')[0] },
    );
    assert.deepEqual((await res.json()).userErrors, ['Stock insuffisant']);
  });

  it('refuse les requêtes d’une autre origine, non JSON ou invalides', async () => {
    const f = mockShopify({});
    assert.equal((await post({ action: 'add' }, { Origin: 'https://pirate.example' })).status, 403);
    assert.equal((await post({ action: 'add' }, { 'Content-Type': 'text/plain' })).status, 415);
    assert.equal((await post({ action: 'add', merchandiseId: 'x', quantity: 1 })).status, 400);
    assert.equal(f.mock.callCount(), 0);
  });

  it('renvoie un panier vide sans cookie, sans appeler Shopify', async () => {
    const f = mockShopify({});
    const res = await panier(new Request('https://kaffka.example/api/panier'));
    assert.equal((await res.json()).cart.totalQuantity, 0);
    assert.equal(f.mock.callCount(), 0);
  });

  it('répond 502 si Shopify est indisponible, 503 si la boutique n’est pas branchée', async () => {
    mock.method(globalThis, 'fetch', async () => new Response('', { status: 500 }));
    mock.method(console, 'error', () => {});
    const res = await panier(
      new Request('https://kaffka.example/api/panier', {
        headers: { Cookie: cartCookie(CART_ID).split(';')[0] },
      }),
    );
    assert.equal(res.status, 502);
    delete process.env.PUBLIC_SHOPIFY_STORE_DOMAIN;
    assert.equal((await panier(new Request('https://kaffka.example/api/panier'))).status, 503);
  });
});

describe('applyCartAction', () => {
  afterEach(() => mock.restoreAll());
  it('met à jour la quantité d’une ligne', async () => {
    mockShopify({
      Cart: () => ({ cart: rawCart(1) }),
      CartLinesUpdate: (v) => {
        assert.deepEqual(v.lines, [{ id: LINE, quantity: 3 }]);
        return { cartLinesUpdate: { cart: rawCart(3), userErrors: [], warnings: [] } };
      },
    });
    const o = await applyCartAction(CONFIG, CART_ID, {
      action: 'update',
      lineId: LINE,
      quantity: 3,
    });
    assert.equal(o.view.totalQuantity, 3);
  });
});

describe('fonction /api/produit', () => {
  beforeEach(() =>
    Object.assign(process.env, {
      PUBLIC_SHOPIFY_STORE_DOMAIN: 'boutique-test.myshopify.com',
      SHOPIFY_API_VERSION: '2026-10',
    }),
  );
  afterEach(() => {
    mock.restoreAll();
    delete process.env.PUBLIC_SHOPIFY_STORE_DOMAIN;
    delete process.env.SHOPIFY_API_VERSION;
  });

  it('renvoie prix et disponibilité, mis en cache 60 s sur le CDN', async () => {
    mockShopify({
      ProductAvailability: () => ({
        product: {
          variants: {
            nodes: [
              {
                id: VARIANT,
                availableForSale: false,
                price: { amount: '12.0', currencyCode: 'EUR' },
                compareAtPrice: null,
              },
            ],
          },
        },
      }),
    });
    const res = await produit(new Request('https://kaffka.example/api/produit?handle=cafe-test'));
    assert.equal(res.status, 200);
    assert.match(res.headers.get('Netlify-CDN-Cache-Control')!, /max-age=60/);
    assert.deepEqual((await res.json()).variants[0], {
      id: VARIANT,
      availableForSale: false,
      price: { amount: 12, currencyCode: 'EUR' },
      compareAtPrice: null,
    });
  });

  it('refuse un handle invalide', async () => {
    const res = await produit(new Request('https://kaffka.example/api/produit?handle=../x'));
    assert.equal(res.status, 400);
  });
});

describe('webhook Shopify → rebuild', () => {
  const SECRET = 'secret-webhook';
  const body = JSON.stringify({ id: 1, title: 'Café' });
  const sign = (b: string, s = SECRET) => createHmac('sha256', s).update(b).digest('base64');
  beforeEach(() =>
    Object.assign(process.env, {
      SHOPIFY_WEBHOOK_SECRET: SECRET,
      NETLIFY_BUILD_HOOK_URL: 'https://api.netlify.com/build_hooks/test',
    }),
  );
  afterEach(() => {
    mock.restoreAll();
    delete process.env.SHOPIFY_WEBHOOK_SECRET;
    delete process.env.NETLIFY_BUILD_HOOK_URL;
  });

  const deliver = (signature: string | null) =>
    webhook(
      new Request('https://kaffka.example/api/shopify/webhook', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Topic': 'products/update',
          ...(signature ? { 'X-Shopify-Hmac-SHA256': signature } : {}),
        },
        body,
      }),
    );

  it('vérifie la signature HMAC en temps constant', () => {
    assert.equal(verifyShopifyHmac(body, sign(body), SECRET), true);
    assert.equal(verifyShopifyHmac(body, sign(body, 'autre'), SECRET), false);
    assert.equal(verifyShopifyHmac(body, null, SECRET), false);
    assert.equal(verifyShopifyHmac(body, 'court', SECRET), false);
  });

  it('déclenche le build hook pour une livraison signée', async () => {
    const f = mock.method(globalThis, 'fetch', async () => new Response('', { status: 200 }));
    const res = await deliver(sign(body));
    assert.equal(res.status, 200);
    const url = new URL(String(f.mock.calls[0].arguments[0]));
    assert.equal(url.searchParams.get('trigger_title'), 'Shopify products/update');
  });

  it('rejette une livraison non signée sans déclencher de build', async () => {
    const f = mock.method(globalThis, 'fetch', async () => new Response(''));
    assert.equal((await deliver(sign(body, 'pirate'))).status, 401);
    assert.equal((await deliver(null)).status, 401);
    assert.equal(f.mock.callCount(), 0);
  });
});
