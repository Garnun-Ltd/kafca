/**
 * Index handle → URL des fiches produits, lu par le tiroir du panier pour
 * relier chaque ligne à sa fiche. Généré au build.
 */
import type { APIRoute } from 'astro';
import { getCatalog, productHref } from '@/lib/shop';

export const GET: APIRoute = async () => {
  const catalog = await getCatalog();
  const index = Object.fromEntries(
    [...catalog.products.keys()]
      .map((h) => [h, productHref(catalog, h)] as const)
      .filter(([, href]) => href !== null),
  );
  return new Response(JSON.stringify(index), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
