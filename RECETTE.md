# Recette — phase 5

Recette du 6 décembre 2026, sur la branche `claude/kind-noether-3yn10a`.

## Comment la rejouer

```bash
npm run ci                 # typage, lint, format, tests, build, audit SEO
npm run preview            # dans un second terminal : sert dist/ sur le port 4321
npm run recette            # parcours navigateur (Playwright + Chromium requis)
npm run todo:client        # régénère TODO-CLIENT.md
```

## Résultats

| Contrôle                                               | Résultat                                                                                                                                                                                             |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Typage, lint, format                                   | 0 erreur                                                                                                                                                                                             |
| Tests unitaires (`npm test`)                           | 58 / 58                                                                                                                                                                                              |
| Audit SEO (`npm run audit:seo`), 33 pages              | conforme                                                                                                                                                                                             |
| Recette navigateur (`npm run recette`)                 | 182 / 182                                                                                                                                                                                            |
| Lighthouse mobile, build de production indexable       | 100 / 100 / 100 / 100 (performance, accessibilité, bonnes pratiques, SEO) sur l'accueil, Bloc Nomade, Bloc événementiel, fiche atelier (la page contact, mesurée à l'époque, a depuis été supprimée) |
| Lighthouse mobile, fiche produit (catalogue d'exemple) | 100 / 100 / 100, SEO limité par le `noindex` volontaire du catalogue fictif                                                                                                                          |
| Verrou d'indexation                                    | vérifié (voir plus bas)                                                                                                                                                                              |

### Ce que couvre la recette navigateur

- Les 33 pages, sur mobile (390 px) et desktop (1280 px) : aucun débordement horizontal, aucune erreur console, aucune ressource en erreur.
- « Animations réduites » : chaque `h1` est entièrement visible immédiatement.
- Clavier : le premier Tab atteint « Aller au contenu », avec un focus visible.
- Menu mobile : fonctionne sans JavaScript.
- Devis : pré-sélection depuis l'URL, formulaire déclaré à Netlify, envoi vide refusé, résumé des erreurs, focus sur le premier champ en erreur.
- Panier (API simulée) : ajout, tiroir ouvert, pastille à jour, Échap, réouverture, départ vers l'URL de checkout.
- Page 404 : liens vers les trois activités.

Défaut trouvé et corrigé pendant la recette : le tableau de la page cookies débordait sur mobile.

### Verrou d'indexation

| Contexte                                           | Résultat                                                                                                                                                                                                                                                                    |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CONTEXT=production` + `SITE_INDEXABLE=true`       | pages publiables en `index, follow`, présentes dans le sitemap ; robots.txt `Allow: /` ; pas d'en-tête `X-Robots-Tag`. Restent en `noindex` et hors sitemap : pages légales, guides, À propos (à compléter), confirmations `/merci/`. La fiche d'exemple n'est pas générée. |
| `deploy-preview` (même avec `SITE_INDEXABLE=true`) | 33 / 33 pages en `noindex, nofollow` ; robots.txt `Disallow: /` ; `X-Robots-Tag: noindex, nofollow` sur tout le site                                                                                                                                                        |

## Non testable ici (à faire sur Netlify et Shopify)

- [ ] Réception réelle des formulaires dans Netlify Forms (devis) et notifications e-mail.
- [ ] Achat de test de bout en bout sur une boutique de développement Shopify (critère de la phase 3).
- [ ] Webhook Shopify → rebuild Netlify.
- [ ] En-têtes de sécurité et HTTPS sur le domaine définitif.
- [ ] Lien externe cnil.fr (le réseau de la session de recette ne l'autorise pas).
- [ ] Tests sur appareils réels (iOS Safari, Android Chrome).

## En attente du client

Voir `TODO-CLIENT.md` (liste générée, 59 points).
