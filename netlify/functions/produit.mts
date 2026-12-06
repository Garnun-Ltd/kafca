/**
 * Prix et disponibilité à jour d'un produit (/api/produit?handle=...).
 * Les fiches produits sont générées au build ; le navigateur rafraîchit
 * ces deux informations à l'affichage pour ne jamais montrer un stock périmé.
 * Réponse mise en cache 60 s sur le CDN Netlify.
 */
import { readShopifyConfig, storefrontRequest } from '../../src/lib/shopify/client.ts';
import { PRODUCT_AVAILABILITY_QUERY } from '../../src/lib/shopify/queries.ts';
import { toMoney, type RawMoney } from '../../src/lib/shopify/normalize.ts';

const HANDLE_RE = /^[a-z0-9][a-z0-9-]{0,254}$/;

interface Data {
  product: {
    variants: {
      nodes: {
        id: string;
        availableForSale: boolean;
        price: RawMoney;
        compareAtPrice: RawMoney | null;
      }[];
    };
  } | null;
}

const json = (status: number, body: unknown, cache = 'no-store') =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Netlify-CDN-Cache-Control': cache,
      'X-Robots-Tag': 'noindex',
    },
  });

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'GET') return json(405, { error: 'methode' });
  const handle = new URL(req.url).searchParams.get('handle') ?? '';
  if (!HANDLE_RE.test(handle)) return json(400, { error: 'requete' });

  let config;
  try {
    config = readShopifyConfig(process.env);
  } catch {
    config = null;
  }
  if (!config) return json(503, { error: 'boutique-indisponible' });

  try {
    const data = await storefrontRequest<Data>(config, PRODUCT_AVAILABILITY_QUERY, { handle });
    if (!data.product) return json(404, { error: 'introuvable' }, 'public, max-age=60');
    return json(
      200,
      {
        variants: data.product.variants.nodes.map((v) => ({
          id: v.id,
          availableForSale: v.availableForSale,
          price: toMoney(v.price),
          compareAtPrice: v.compareAtPrice ? toMoney(v.compareAtPrice) : null,
        })),
      },
      'public, max-age=60, stale-while-revalidate=300',
    );
  } catch (e) {
    console.error('[produit]', e);
    return json(502, { error: 'boutique-indisponible' });
  }
}

export const config = { path: '/api/produit' };
