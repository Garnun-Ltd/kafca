# KAFCA — site vitrine et boutique

Site de la marque KAFCA : **BLOC NOMADE** (coffee shop mobile), **MASTERCLASS** (ateliers) et **SHOP** (cafés et matériel, via Shopify).

- Cahier des charges technique et règles du projet : [`CLAUDE.md`](./CLAUDE.md)
- Stack : Astro 7 (statique), Tailwind CSS 4, TypeScript, Netlify (fonctions pour le devis et le panier), Shopify Storefront API 2026-10, Luma (liens sortants).

> ⚠️ Ce projet est **totalement indépendant de BLOC PASS**. Ne jamais réutiliser ni modifier le site Netlify ou le projet Supabase BLOC PASS.

## Prérequis

- Node.js ≥ 22.23.4 (voir `.nvmrc`)
- npm

## Installation

```bash
npm ci
cp .env.example .env
npm run dev
```

Le site tourne sur http://localhost:4321.

## Commandes

| Commande              | Rôle                                                                             |
| --------------------- | -------------------------------------------------------------------------------- |
| `npm run dev`         | Serveur de développement                                                         |
| `npm run build`       | Génère le site statique dans `dist/`                                             |
| `npm run preview`     | Sert le contenu de `dist/` en local                                              |
| `npm run check`       | Vérification des types (Astro + TypeScript)                                      |
| `npm run lint`        | ESLint                                                                           |
| `npm run format`      | Formate le code avec Prettier                                                    |
| `npm run audit:seo`   | Audit SEO du build (à lancer après `build`)                                      |
| `npm test`            | Tests unitaires (devis, contact, masterclass, Shopify)                           |
| `npm run ci`          | Toute la chaîne : types, lint, format, build, audit                              |
| `npm run recette`     | Parcours navigateur sur `npm run preview` (Playwright requis, voir `RECETTE.md`) |
| `npm run todo:client` | Génère `TODO-CLIENT.md` : tout ce qui attend le client                           |

## Variables d'environnement

Documentées dans [`.env.example`](./.env.example). À renseigner dans Netlify : _Site configuration > Environment variables_. **Aucun secret dans le dépôt.**

| Variable                           | Public | Rôle                                                   |
| ---------------------------------- | :----: | ------------------------------------------------------ |
| `PUBLIC_SITE_URL`                  |  oui   | URL canonique du site (sans slash final)               |
| `SITE_INDEXABLE`                   |  non   | Verrou de mise en ligne (voir ci-dessous)              |
| `PUBLIC_SHOPIFY_STORE_DOMAIN`      |  oui   | `xxx.myshopify.com` ; vide = pas de boutique           |
| `SHOPIFY_API_VERSION`              |  non   | Version **stable** de l'API Storefront, ex. `2026-10`  |
| `SHOPIFY_STOREFRONT_PRIVATE_TOKEN` | secret | Jeton privé Storefront (build + fonctions)             |
| `PUBLIC_SHOPIFY_STOREFRONT_TOKEN`  |  oui   | Jeton public Storefront (repli, optionnel)             |
| `SHOPIFY_WEBHOOK_SECRET`           | secret | Clé de signature des webhooks Shopify                  |
| `PUBLIC_ANALYTICS_ID`              |  oui   | Mesure d'audience (outil à choisir)                    |
| `NETLIFY_BUILD_HOOK_URL`           | secret | Build hook déclenché par les webhooks produits Shopify |

## Indexation : le verrou de mise en ligne

Le site n'est indexable par les moteurs **que si les deux conditions sont réunies** :

1. le déploiement est le contexte Netlify `production` (`CONTEXT=production`, fourni par Netlify) ;
2. `SITE_INDEXABLE=true` est défini dans Netlify.

Dans tous les autres cas (local, prévisualisations, branches, production avant lancement), trois protections s'appliquent :

- `<meta name="robots" content="noindex, nofollow">` sur chaque page ;
- `robots.txt` en `Disallow: /` ;
- en-tête HTTP `X-Robots-Tag: noindex, nofollow` (fichier `_headers` généré au build).

**Jour du lancement** : passer `SITE_INDEXABLE` à `true` dans Netlify, puis redéployer.

La 404, le panier et les pages de confirmation restent en `noindex` en toutes circonstances et sont exclus du sitemap.

## Contrôles SEO automatiques

`npm run audit:seo` analyse chaque page de `dist/` et fait échouer le build (Netlify et GitHub Actions) si :

- la page n'a pas exactement un `h1` ;
- le `title` ou la meta description manque, ou est dupliqué sur une autre page ;
- la canonical n'est pas absolue, n'a pas de slash final ou ne correspond pas à l'URL ;
- une balise Open Graph ou Twitter Card manque ;
- le fil d'Ariane ou le JSON-LD `BreadcrumbList` manque (hors accueil) ;
- un JSON-LD est invalide ;
- une image n'a pas d'`alt` ou de dimensions explicites ;
- un lien interne est cassé ou n'a pas de slash final.
- un JSON-LD `Event` est hors fiche atelier, sans date affichée, sans lieu, ou sans son lien de réservation dans la page ;
- une fiche atelier n'a ni lien Luma ni mention « Dates à venir » ;
- un lien `target="_blank"` n'a pas `rel="noopener"` ;
- une page non indexable (fiche d'exemple, ou `noindex` en mode indexable) figure dans le sitemap.
- une fiche produit n'a pas de JSON-LD `Product` avec des `Offer` complètes dont le prix est affiché.
- une page à compléter (bandeau `data-incomplete` : légal, guide non relu, à propos sans histoire) n'est pas en `noindex` ou figure dans le sitemap ;
- un guide n'a pas de JSON-LD `Article` ou ne renvoie ni vers un atelier ni vers un produit.

Il signale aussi (sans bloquer) les titles de plus de 65 caractères, les descriptions de plus de 160 et les fiches produit sans guide associé.

## Où modifier quoi

| Besoin                                       | Fichier                                    |
| -------------------------------------------- | ------------------------------------------ |
| Nom de marque, baseline, réseaux, navigation | `src/config/site.ts`                       |
| Textes des trois cartes de l'accueil         | `src/config/site.ts`                       |
| Couleurs, polices, espacements (identité)    | `src/styles/global.css`                    |
| Fiche technique BLOC NOMADE                  | `src/data/bloc-specs.ts`                   |
| Ateliers, dates, liens Luma                  | `src/content/masterclass/`                 |
| Vente de café aux participants (affichage)   | `src/data/masterclass.ts`                  |
| Collections de la boutique, mentions panier  | `src/data/shop.ts`                         |
| Photos éditoriales et textes alternatifs     | `src/data/photos.ts`, `src/assets/photos/` |
| Pages légales                                | `src/content/legal/`                       |
| Guides et recettes                           | `src/content/guides/`                      |
| Texte de la page À propos                    | `src/data/about.ts`                        |
| Redirections 301                             | `public/_redirects`                        |
| En-têtes de sécurité, configuration du build | `netlify.toml`                             |

Un lien n'apparaît dans la navigation que si sa page existe (`ready: true` dans `src/config/site.ts`).

## Déploiement Netlify

1. Créer un **nouveau** site Netlify relié à ce dépôt (jamais le site BLOC PASS).
2. La configuration est lue depuis `netlify.toml` : commande `npm run build && npm run audit:seo`, dossier `dist`.
3. Renseigner les variables d'environnement, en laissant `SITE_INDEXABLE=false` jusqu'au lancement.
4. Activer HTTPS (Let's Encrypt) une fois le domaine branché.
5. Google Search Console : déposer le fichier de vérification fourni par Google dans `public/`.
6. Formulaires : vérifier que la détection des formulaires est active (_Forms > Enable form detection_), puis configurer les notifications e-mail (_Forms > <formulaire> > Form notifications_) : `devis`, et `contact-shop`, `contact-bloc`, `contact-masterclass`, `contact-autre` (une adresse par activité si besoin).

### Formulaire de devis

Parcours : navigateur → fonction `/api/devis` (validation serveur) → Netlify Forms → page `/bloc-nomade/devis/merci/`.

- Pot de miel rempli : succès simulé, rien n'est enregistré.
- Données invalides : retour au formulaire avec les champs en erreur.
- Échec d'enregistrement : retour au formulaire avec un message d'erreur d'envoi.

### Formulaire de contact

Parcours : navigateur → fonction `/api/contact` (mêmes règles côté navigateur et serveur, `src/lib/forms/contact.ts`) → formulaire Netlify choisi selon l'objet (`contact-shop`, `contact-bloc`, `contact-masterclass`, `contact-autre`) → page `/contact/merci/`. Un lien `/contact/?objet=masterclass` pré-sélectionne l'objet.

### Pages à compléter

Les pages légales (`complete: true`), les guides (`relu: true`) et la page À propos (`story` dans `src/data/about.ts`) restent en `noindex`, hors sitemap et avec un bandeau tant que le client n'a pas fourni ou validé leur texte. Les blocs « À compléter — TODO(client) » sont visibles sur la page.

### Boutique Shopify

Parcours : pages produits générées au build → prix et stock rafraîchis par `/api/produit` → panier via `/api/panier` (cookie HttpOnly) → checkout hébergé par Shopify.

Mise en service :

1. Dans Shopify, installer le canal **Headless** et créer une vitrine : il fournit le jeton public et le jeton privé de l'API Storefront.
2. Publier les produits sur ce canal (fiche produit > Canaux de vente).
3. Créer les collections avec les handles `cafes`, `extraction-douce`, `equipement`, `kits` (voir `src/data/shop.ts`).
4. Renseigner dans Netlify : `PUBLIC_SHOPIFY_STORE_DOMAIN`, `SHOPIFY_API_VERSION`, `SHOPIFY_STOREFRONT_PRIVATE_TOKEN`.
5. Créer un build hook Netlify et le mettre dans `NETLIFY_BUILD_HOOK_URL`.
6. Dans Shopify (Paramètres > Notifications > Webhooks), créer les webhooks « Création de produit », « Mise à jour de produit », « Suppression de produit », format JSON, vers `https://<domaine>/api/shopify/webhook`, puis copier la clé de signature affichée dans `SHOPIFY_WEBHOOK_SECRET`.
7. Redéployer, puis passer une commande de test (passerelle de test Shopify).

Chaque trimestre, vérifier la version stable de l'API ([calendrier Shopify](https://shopify.dev/docs/api/usage/versioning)) et mettre à jour `SHOPIFY_API_VERSION`.

Sans boutique branchée, le site affiche hors production un catalogue d'exemple fictif (`src/lib/shopify/fixtures.ts`), et en production « La boutique ouvre prochainement ».

### Masterclass : publier des dates

Dans la fiche de l'atelier (`src/content/masterclass/<atelier>.md`), ajouter une session :

```yaml
sessions:
  - start: '2027-03-14T10:00:00+01:00' # fuseau obligatoire
    end: '2027-03-14T12:00:00+01:00'
    lumaUrl: https://lu.ma/... # sinon le lien Luma de l'atelier
```

Les sessions passées disparaissent au build suivant : programmer un déclenchement régulier du build hook Netlify (par exemple chaque nuit) dès que des dates sont publiées.

## Accès à transmettre au client

- [ ] Dépôt GitHub (propriété ou accès administrateur)
- [ ] Site Netlify (propriété du compte d'équipe)
- [ ] Boutique Shopify (le client est propriétaire, le prestataire est collaborateur)
- [ ] Bureau d'enregistrement du nom de domaine
- [ ] Google Search Console
- [ ] Outil de mesure d'audience
- [ ] Comptes Luma
