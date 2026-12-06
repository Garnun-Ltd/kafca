/**
 * robots.txt généré au build.
 * Hors production (ou tant que SITE_INDEXABLE n'est pas à true) : tout est bloqué.
 */
import type { APIRoute } from 'astro';
import { isSiteIndexable } from '@/lib/seo';

export const GET: APIRoute = ({ site }) => {
  const sitemap = new URL('sitemap-index.xml', site).href;
  const body = isSiteIndexable()
    ? ['User-agent: *', 'Allow: /', 'Disallow: /panier/', '', `Sitemap: ${sitemap}`]
    : ['# Environnement non public : indexation désactivée.', 'User-agent: *', 'Disallow: /'];
  return new Response(`${body.join('\n')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
