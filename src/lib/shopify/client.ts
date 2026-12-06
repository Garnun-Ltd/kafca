/**
 * Client minimal de l'API Storefront (GraphQL), sans dépendance.
 * Utilisé au build (catalogue) et par les fonctions Netlify (panier, prix).
 *
 * Authentification (doc Shopify, Storefront API 2026-10) :
 *  - jeton privé  → en-tête Shopify-Storefront-Private-Token (serveur uniquement),
 *    + Shopify-Storefront-Buyer-IP quand la requête vient d'un acheteur ;
 *  - jeton public → en-tête X-Shopify-Storefront-Access-Token ;
 *  - sans jeton   → accès « tokenless » (produits, collections, panier).
 *
 * TypeScript « effaçable » : importé tel quel par Node dans les tests.
 */

export interface ShopifyConfig {
  /** ex. ma-boutique.myshopify.com */
  domain: string;
  /** ex. 2026-10 */
  apiVersion: string;
  privateToken: string | null;
  publicToken: string | null;
}

const DOMAIN_RE = /^[a-z0-9][a-z0-9-]*(\.[a-z0-9-]+)+$/i;
const VERSION_RE = /^\d{4}-(01|04|07|10)$/;

type Env = Record<string, string | undefined>;

/**
 * Lit la configuration Shopify. Renvoie null si la boutique n'est pas
 * branchée (domaine absent). Lève une erreur si elle est mal renseignée.
 */
export function readShopifyConfig(env: Env): ShopifyConfig | null {
  const domain = env.PUBLIC_SHOPIFY_STORE_DOMAIN?.trim()
    .replace(/^https?:\/\//, '')
    .replace(/\/$/, '');
  if (!domain) return null;
  if (!DOMAIN_RE.test(domain))
    throw new Error(`PUBLIC_SHOPIFY_STORE_DOMAIN invalide : « ${domain} »`);
  const apiVersion = env.SHOPIFY_API_VERSION?.trim() ?? '';
  if (!VERSION_RE.test(apiVersion))
    throw new Error(
      `SHOPIFY_API_VERSION manquante ou invalide (« ${apiVersion} ») : indiquer une version stable, ex. 2026-10.`,
    );
  return {
    domain,
    apiVersion,
    privateToken: env.SHOPIFY_STOREFRONT_PRIVATE_TOKEN?.trim() || null,
    publicToken: env.PUBLIC_SHOPIFY_STOREFRONT_TOKEN?.trim() || null,
  };
}

export const storefrontEndpoint = (c: ShopifyConfig) =>
  `https://${c.domain}/api/${c.apiVersion}/graphql.json`;

export function storefrontHeaders(
  c: ShopifyConfig,
  buyerIp?: string | null,
): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (c.privateToken) {
    headers['Shopify-Storefront-Private-Token'] = c.privateToken;
    if (buyerIp) headers['Shopify-Storefront-Buyer-IP'] = buyerIp;
  } else if (c.publicToken) {
    headers['X-Shopify-Storefront-Access-Token'] = c.publicToken;
  }
  return headers;
}

export class ShopifyError extends Error {
  readonly status: number | null;
  constructor(message: string, status: number | null = null) {
    super(message);
    this.name = 'ShopifyError';
    this.status = status;
  }
}

/** Exécute une requête GraphQL. Lève ShopifyError en cas d'échec HTTP ou GraphQL. */
export async function storefrontRequest<T>(
  config: ShopifyConfig,
  query: string,
  variables: Record<string, unknown> = {},
  opts: { buyerIp?: string | null; timeoutMs?: number } = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(storefrontEndpoint(config), {
      method: 'POST',
      headers: storefrontHeaders(config, opts.buyerIp),
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(opts.timeoutMs ?? 10000),
    });
  } catch (e) {
    throw new ShopifyError(`Shopify injoignable : ${(e as Error).message}`);
  }
  if (!res.ok) throw new ShopifyError(`Shopify a répondu ${res.status}`, res.status);
  const body = (await res.json()) as { data?: T; errors?: { message: string }[] };
  if (body.errors?.length)
    throw new ShopifyError(`Erreur GraphQL : ${body.errors.map((e) => e.message).join(' ; ')}`);
  if (!body.data) throw new ShopifyError('Réponse Shopify vide');
  return body.data;
}
