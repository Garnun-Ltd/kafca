/**
 * Webhook Shopify → rebuild Netlify (/api/shopify/webhook).
 *
 * Abonnements à créer dans Shopify : products/create, products/update,
 * products/delete (et collections/* si besoin), au format JSON, vers
 * https://<domaine>/api/shopify/webhook.
 *
 * Doc Shopify (verify-deliveries) : signature HMAC-SHA256 du corps BRUT,
 * encodée en base64, dans l'en-tête X-Shopify-Hmac-SHA256 ; réponse 2xx
 * attendue en moins de 5 s, sinon Shopify réessaie (8 fois sur 4 h).
 * Le déclenchement du build hook est idempotent : un doublon relance au
 * pire un build de plus.
 */
import { createHmac, timingSafeEqual } from 'node:crypto';

export function verifyShopifyHmac(rawBody: string, header: string | null, secret: string): boolean {
  if (!header) return false;
  const expected = createHmac('sha256', secret).update(rawBody, 'utf8').digest();
  const received = Buffer.from(header, 'base64');
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') return new Response('Méthode non autorisée', { status: 405 });

  const secret = process.env.SHOPIFY_WEBHOOK_SECRET;
  const hook = process.env.NETLIFY_BUILD_HOOK_URL;
  if (!secret || !hook) {
    console.error('[webhook] SHOPIFY_WEBHOOK_SECRET ou NETLIFY_BUILD_HOOK_URL manquant');
    return new Response('Configuration incomplète', { status: 500 });
  }

  const raw = await req.text();
  if (!verifyShopifyHmac(raw, req.headers.get('x-shopify-hmac-sha256'), secret))
    return new Response('Signature invalide', { status: 401 });

  const topic = (req.headers.get('x-shopify-topic') ?? 'shopify').replace(/[^a-z/_]/gi, '');
  const url = new URL(hook);
  url.searchParams.set('trigger_title', `Shopify ${topic}`);
  try {
    const res = await fetch(url, { method: 'POST', signal: AbortSignal.timeout(4000) });
    if (!res.ok) throw new Error(`build hook ${res.status}`);
  } catch (e) {
    console.error('[webhook] build hook en échec :', e);
    return new Response('Rebuild non déclenché', { status: 502 });
  }
  return new Response('OK', { status: 200 });
}

export const config = { path: '/api/shopify/webhook' };
