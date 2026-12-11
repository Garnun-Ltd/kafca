# KAFCA — Brief de développement

Brief destiné à Claude Code pour lancer le développement du site KAFCA.
À placer à la racine du dépôt (peut être renommé `CLAUDE.md`).

Source : « Cahier des charges KAFCA et organigramme » (7 pages) + arbitrages de la consultante en charge du site et du SEO.

---

## 1. Le projet en bref

KAFCA est une marque ombrelle autour du café de spécialité. Le site présente trois activités et doit générer de la visibilité organique (SEO) et des demandes de devis.

| Activité | Rôle sur le site | Conversion attendue |
|---|---|---|
| KAFCA SHOP | Vente en ligne de cafés et de matériel de préparation | Achat (checkout Shopify) |
| BLOC NOMADE | Coffee shop mobile : modules, événementiel, B2B. Garde sa propre identité visuelle | Demande de devis |
| KAFCA MASTERCLASS | Ateliers (slow coffee, espresso) | Clic vers la réservation Luma |
| KAFCA ROASTING | Développement futur | Aucune page au lancement |

Priorité business et SEO : **BLOC NOMADE d'abord**, puis MASTERCLASS, puis SHOP.

Langue : français uniquement au lancement. Public : France, avec un ancrage local Paris / Île-de-France pour BLOC NOMADE et les masterclasses.

---

## 2. Règles à ne jamais enfreindre

1. **Ne jamais toucher à BLOC PASS.** Il existe un projet Netlify et un projet Supabase « BLOC PASS ». Le site KAFCA est totalement indépendant : nouveau dépôt, nouveau site Netlify, aucun accès ni modification sur ces projets.
2. **Ne rien inventer.** Les prix, dimensions, références, capacités, délais d'installation, adresses, dates et conditions de vente non fournis restent des placeholders marqués `TODO(client)`. Voir la liste en section 11.
3. **Aucun secret dans le dépôt.** Tokens et identifiants uniquement en variables d'environnement, avec un `.env.example` documenté.
4. **Le nom « KAFCA » et le domaine ne sont pas validés.** Nom de marque, domaine, baseline et réseaux sociaux vivent dans un seul fichier de configuration (`src/config/site.ts`), jamais en dur dans les pages.
5. **Pas d'indexation avant la mise en ligne.** Les déploiements de prévisualisation et de staging sont en `noindex` ; seule la production est indexable.
6. **Demander avant** toute action irréversible ou payante : achat de domaine, souscription, publication, envoi d'e-mail.

---

## 3. Stack

Architecture headless : un site vitrine qui affiche lui-même le catalogue Shopify, le tout sur un seul domaine.

- **Framework : Astro** (TypeScript, rendu statique par défaut, îlots interactifs uniquement pour le panier et les formulaires).
- **Styles : Tailwind CSS** avec des design tokens centralisés (couleurs, typographies, espacements).
- **E-commerce : Shopify via l'API Storefront (GraphQL).** Shopify reste l'outil d'administration du client pour les produits, prix, visuels, stocks, livraisons, taxes et codes promo. Le paiement se fait sur le checkout hébergé par Shopify.
- **Contenus éditoriaux : collections de contenu Astro** (fichiers Markdown/MDX typés) pour les offres BLOC, les masterclasses, les guides et les pages légales.
- **Hébergement : Netlify** (nouveau site dédié). Formulaires via Netlify Forms.
- **Réservation : Luma**, par simple lien sortant depuis chaque fiche atelier.

Avant de coder l'intégration Shopify, **consulter la documentation Shopify en vigueur** pour la version de l'API Storefront, le type de token à utiliser et l'API Cart. Ne pas se fier à des versions mémorisées. La version d'API est une variable d'environnement.

### Données produits

- Pages collections et produits générées au build à partir de l'API Storefront.
- Prix et disponibilité rafraîchis côté client à l'affichage, pour ne jamais montrer un stock périmé.
- Un webhook Shopify (création/mise à jour/suppression de produit) déclenche un build hook Netlify.
- Panier : API Cart de Shopify, identifiant de panier conservé côté navigateur, redirection vers `checkoutUrl`.

### Variables d'environnement

```
PUBLIC_SITE_URL=
PUBLIC_SHOPIFY_STORE_DOMAIN=
PUBLIC_SHOPIFY_STOREFRONT_TOKEN=
SHOPIFY_API_VERSION=
PUBLIC_ANALYTICS_ID=
NETLIFY_BUILD_HOOK_URL=
```

---

## 4. Arborescence et plan d'URL

Site multi-pages. Une page = une intention de recherche. URLs en français, en minuscules, sans accents, avec tirets.

| URL | Page | Intention de recherche visée |
|---|---|---|
| `/` | Accueil | Marque ; accès rapide aux trois activités |
| `/bloc-nomade/` | Présentation du concept et des modules | coffee shop mobile, bar à café mobile |
| `/bloc-nomade/evenementiel/` | Prestations café pour événements | bar à café événementiel, barista événement entreprise Paris |
| `/bloc-nomade/location/` | Location du module | location coffee shop mobile, location bar à café |
| `/bloc-nomade/vente/` | Achat du module | acheter coffee cart, module coffee shop clé en main |
| `/bloc-nomade/formation/` | Formation des équipes clientes | formation barista entreprise |
| `/bloc-nomade/devis/` | Formulaire de devis B2B | — (conversion) |
| `/masterclass/` | Programme et formats | atelier café Paris, cours barista Paris |
| `/masterclass/[slug]/` | Une fiche par atelier | atelier V60, atelier Chemex, cours espresso maison |
| `/shop/` | Entrée boutique | café de spécialité en ligne |
| `/shop/[collection]/` | Collections : cafés, extraction douce, équipement, kits | café en grains de spécialité, kit V60, kit Chemex |
| `/shop/[collection]/[produit]/` | Fiche produit | nom du produit + marque |
| `/guides/` | Index des guides | — |
| `/guides/[slug]/` | Guides et recettes | recette V60, régler sa mouture, Chemex ratio |
| `/a-propos/` | Histoire, sourcing, valeurs | marque |
| `/contact/` | Coordonnées et formulaire | marque + contact |
| `/mentions-legales/`, `/confidentialite/`, `/cgv/`, `/cookies/` | Pages légales | — |

Les mots-clés ci-dessus sont des hypothèses de départ, pas des volumes mesurés. Ils servent à nommer les pages et à rédiger les `title` ; ils seront ajustés après une étude de mots-clés.

Navigation principale : ACCUEIL · SHOP · BLOC NOMADE · MASTERCLASS · À PROPOS · CONTACT. Les guides sont accessibles depuis le pied de page, les fiches produits et les fiches atelier.

---

## 5. Exigences SEO (à traiter comme des critères d'acceptation)

### Sur chaque page

- Un seul `h1`, hiérarchie de titres cohérente.
- `title` et `meta description` uniques, définis dans le front matter ou générés depuis Shopify, avec un gabarit de repli.
- URL canonique absolue.
- Balises Open Graph et Twitter Card avec image dédiée.
- Fil d'Ariane visible et balisé, sauf sur l'accueil.
- Texte alternatif obligatoire sur toutes les images (le build échoue s'il manque sur une image de contenu).

### Au niveau du site

- `sitemap.xml` généré automatiquement, `robots.txt` pointant dessus.
- `noindex` sur tout environnement hors production, sur le panier et sur les pages de confirmation de formulaire.
- Redirections 301 gérées dans un fichier dédié ; slash final cohérent partout.
- Page 404 utile, avec liens vers les trois activités.
- Maillage interne : chaque guide renvoie vers les produits concernés et vers l'atelier lié ; chaque fiche produit renvoie vers le guide correspondant ; chaque page BLOC renvoie vers le devis.

### Données structurées (JSON-LD)

| Type | Où |
|---|---|
| `Organization` + `WebSite` | Accueil |
| `BreadcrumbList` | Toutes les pages sauf l'accueil |
| `Product` avec `Offer` (prix, devise, disponibilité) | Fiches produits |
| `Event` (date, lieu, prix, lien de réservation) | Fiches masterclass, uniquement quand une date réelle existe |
| `Service` | Pages BLOC NOMADE |
| `FAQPage` | Pages qui affichent une vraie FAQ visible |
| `Article` | Guides |
| `LocalBusiness` | Uniquement si le client confirme une adresse publique |

Ne jamais baliser une information qui n'est pas visible sur la page ou qui n'est pas validée.

### Performance

- Objectif Lighthouse mobile : 90+ en performance, SEO et accessibilité sur l'accueil, une page BLOC, une fiche atelier et une fiche produit.
- Images en formats modernes, dimensions explicites, chargement différé sous la ligne de flottaison.
- Polices auto-hébergées, deux familles au maximum.
- JavaScript côté client limité au panier, aux formulaires et au bandeau cookies.

### Mesure

- Outil de mesure d'audience respectueux de la vie privée, branché derrière le consentement si nécessaire.
- Événements suivis : envoi du formulaire de devis, envoi du formulaire de contact, clic vers Luma, ajout au panier, départ vers le checkout.
- Fichier de vérification Google Search Console prévu.

---

## 6. Spécifications par section

### Accueil

Proposition de valeur, trois blocs d'entrée vers les activités, mise en avant d'un atelier à venir et de quelques produits. Pas de carrousel automatique.

### BLOC NOMADE

- Identité propre : la section peut avoir sa palette et son logo tout en gardant l'en-tête et le pied de page KAFCA.
- Contenu de chaque offre dans une collection `bloc` (titre, résumé, usages, inclus, FAQ, visuels).
- Bloc « fiche technique » alimenté par un fichier de données unique (`src/data/bloc-specs.ts`) : machine, moulin, gestion de l'eau, électricité, dimensions, poids, temps d'installation. **Toutes les valeurs sont des `TODO(client)`** tant qu'elles ne sont pas confirmées ; le composant n'affiche pas les champs vides.
- Ne pas mélanger anciennes et nouvelles configurations du module : une seule configuration de référence dans le fichier de données.
- La promesse « clé en main, 30 minutes, une prise, pas de plomberie » est un texte de travail non confirmé : la placer derrière un flag de contenu désactivé par défaut.
- **Formulaire de devis** (Netlify Forms) : type de besoin (événement, location, achat, formation), date, lieu, nombre de personnes, société, nom, e-mail, téléphone, message. Champ pot de miel anti-spam, validation côté client et serveur, page de confirmation, consentement RGPD explicite.

### MASTERCLASS

- Collection `masterclass` : titre, thématique, durée, prix, niveau requis, contenu pédagogique, matériel utilisé, lieu, dates, URL Luma.
- Le bouton de réservation ouvre la page Luma de l'atelier ; aucune réservation gérée sur le site.
- Un atelier sans date affiche « dates à venir » et un lien de contact, sans balisage `Event`.
- Mention de la vente complémentaire de café aux participants : texte fourni par le client.

### SHOP

- Collections de lancement : cafés, extraction douce, équipement, kits.
- Fiche produit : visuels, variantes (format 250 g / 1 kg, mouture si applicable), prix, disponibilité, description, notes de dégustation ou caractéristiques, lien vers le guide associé.
- Panier en tiroir latéral, accessible au clavier, puis redirection vers le checkout Shopify.
- État vide et état d'erreur prévus si l'API Shopify ne répond pas : le site vitrine reste consultable.

### GUIDES

Collection `guides` en MDX : recettes et méthodes. Composant « produits liés » qui interroge Shopify par handle.

### À PROPOS et CONTACT

Contact : un formulaire avec un champ « objet » (shop, BLOC NOMADE, masterclass, autre) qui route la demande. Coordonnées et réseaux sociaux lus depuis `src/config/site.ts`.

---

## 7. Direction artistique

Univers éditorial, contemporain, minimal et soigné ; mise en page aérée, typographies lisibles, grande place à la photographie.

La direction artistique finale dépend de références visuelles que le client n'a pas encore fournies. En attendant :

- Construire sur des **tokens** (couleurs, polices, rayons, espacements) faciles à remplacer.
- Utiliser des blocs gris de la bonne proportion à la place des photos ; ne pas intégrer d'images de banque d'images ni de logos provisoires.
- Mobile-first, puis tablette et desktop.

---

## 8. Accessibilité, légal, sécurité

- Contrastes AA, navigation complète au clavier, focus visibles, libellés de formulaire associés.
- Bandeau de consentement cookies conforme, refus aussi simple que l'acceptation, aucun traceur non essentiel avant consentement.
- Pages légales en gabarits avec contenu `TODO(client)` : mentions légales, confidentialité, CGV, cookies.
- En-têtes de sécurité configurés dans `netlify.toml` ; HTTPS forcé.

---

## 9. Phases et critères de sortie

| Phase | Contenu | Terminé quand |
|---|---|---|
| 0. Socle | Projet Astro, Tailwind, tokens, config du site, mise en page commune, composant SEO, sitemap, robots, 404, `netlify.toml`, CI (lint, typage, build) | Le build passe et une page d'exemple sort avec toutes les balises de la section 5 |
| 1. BLOC NOMADE | Collection `bloc`, cinq pages, fiche technique, formulaire de devis | Le formulaire arrive dans Netlify Forms et les pages valident leur JSON-LD |
| 2. MASTERCLASS | Collection, index, gabarit de fiche, lien Luma | Une fiche d'exemple avec et sans date s'affiche correctement |
| 3. SHOP | Client Storefront, collections, fiches produits, panier, checkout, webhook de rebuild | Un achat de test aboutit sur une boutique de développement |
| 4. Contenus | Accueil, à propos, contact, guides, pages légales | Toutes les URL de la section 4 existent |
| 5. Recette | Audit Lighthouse, tests mobiles, liens, formulaires, parcours d'achat, vérification du `noindex` hors production | Objectifs de la section 5 atteints et liste des `TODO(client)` restants générée |

Travailler une phase à la fois, avec un commit par étape cohérente. À la fin de chaque phase, résumer ce qui est fait, ce qui reste bloqué par le client et ce qui doit être validé.

---

## 10. Structure de dépôt attendue

```
src/
  config/site.ts          nom de marque, domaine, réseaux, navigation
  data/bloc-specs.ts      fiche technique du module
  content/
    bloc/                 offres BLOC NOMADE
    masterclass/          ateliers
    guides/               guides et recettes
    legal/                pages légales
  lib/shopify/            client Storefront, requêtes, types
  components/
    seo/                  balises meta, JSON-LD, fil d'Ariane
    shop/                 carte produit, panier, variantes
    forms/                devis, contact
  layouts/
  pages/
public/
netlify.toml
.env.example
README.md                 installation, variables, déploiement, accès à transmettre
```

---

## 11. En attente du client — ne pas inventer

- Nom de marque définitif, disponibilité de la marque et nom de domaine.
- Logos KAFCA et BLOC NOMADE, références visuelles, photos.
- BLOC NOMADE : configuration retenue, dimensions, poids, puissance électrique, gestion de l'eau, temps réel d'installation, prix, conditions de location, de vente et de leasing, garanties.
- Masterclasses : durées par atelier, dates, lieux, liens Luma. Tarifs de travail à confirmer : 50 € pour 2 heures, 70 € pour 3 heures.
- Catalogue : références exactes, prix, descriptions, stocks, frais de port, zones de livraison, conditions de vente.
- Coordonnées, adresse publique éventuelle, réseaux sociaux.
- Textes légaux et identité de la structure juridique éditrice.

---

## 12. Premier message à donner à Claude Code

> Lis `KAFCA-brief-dev.md` en entier. Commence par la phase 0 uniquement. Avant d'écrire du code, propose-moi le plan de la phase 0 et les choix techniques à valider (versions, dépendances). Respecte les règles de la section 2, en particulier : ne touche à aucun projet BLOC PASS et n'invente aucune donnée client.

---

## 13. Décisions prises (journal)

Arbitrages validés par la consultante après la rédaction du brief. Ils complètent les sections ci-dessus et priment sur elles en cas de conflit.

### Décembre 2026 — lancement de la phase 0

- **Versions** : Node ≥ 22.23.4, Astro 7, Tailwind 4 (via `@tailwindcss/vite`, tokens dans `@theme`), **TypeScript 6** (et non 7 : `@astrojs/check` et `typescript-eslint` ne le supportent pas encore), ESLint 10 + Prettier 3, npm.
- **Rendu** : 100 % statique, sans adaptateur Netlify.
- **Variables d'environnement ajoutées** :
  - `SHOPIFY_STOREFRONT_PRIVATE_TOKEN` : jeton privé de l'API Storefront, utilisé uniquement au build, jamais préfixé `PUBLIC_`.
  - `SITE_INDEXABLE` : verrou de mise en ligne. Le site n'est indexable que si `CONTEXT=production` (Netlify) **et** `SITE_INDEXABLE=true`. La production reste donc en `noindex` jusqu'au lancement officiel.
- **Mesure d'audience** : outil non choisi (Plausible ou Matomo sans cookies, à décider par la cliente, abonnement payant).
- **Direction artistique provisoire** : sobre, fond blanc, typographie élégante. Titres en serif (Cormorant Garamond), texte courant en sans-serif (Inter), deux familles auto-hébergées via Fontsource. L'identité visuelle définitive sera fournie plus tard : elle se branchera sur les tokens de `src/styles/global.css`.
- **Accueil** : présente les trois activités sous forme de trois entrées cliquables qui mènent chacune à sa section. Ordre = priorité business (BLOC NOMADE, MASTERCLASS, SHOP), modifiable dans `src/config/site.ts`.
- **Navigation** : un lien n'apparaît dans l'en-tête ou le pied de page que si sa page existe (`ready: true` dans `src/config/site.ts`). L'audit SEO refuse tout lien interne cassé.

### Décembre 2026 — direction artistique « finesse japonaise »

Références données par la consultante : Meiso (The Offsite), Yushi Design Studio, Nogiku, 9bar. On s'en inspire, on ne les copie pas.

- **Principes** : fond blanc, beaucoup de vide (ma), encre sumi, filets très fins, serif fin avec une seconde ligne en italique, étiquettes en capitales très espacées, texte vertical décoratif, page courante entre crochets fins.
- **Palette** (`src/styles/global.css`) : paper `#ffffff`, washi `#f7f5f0`, ink `#1c1b19`, ink-muted `#5f5b54`, line `#e4e0d8`, accent `#6a5442`. Sand `#c0b4a2` et sage `#9a9c80` : décor uniquement, jamais pour du texte.
- **Mouvement, 100 % CSS, aucun JavaScript** :
  - au chargement : titre qui émerge de la brume (flou → net), fondus décalés, espacement du logo qui s'ouvre, vapeur lente derrière le hero ;
  - au défilement (`animation-timeline: view()`, amélioration progressive) : rideau sur les visuels, filets qui se tracent, fondus des textes, repère vertical de progression ;
  - `prefers-reduced-motion` : tout est affiché immédiatement, la vapeur et le repère sont retirés.
- **Garde-fous** :
  - les animations de texte se terminent dès que l'élément est entièrement visible (contraste AA garanti) ;
  - le titre ne démarre jamais à opacité 0, pour ne pas retarder le LCP ;
  - toute animation `scroll()` / `view()` doit contenir un `var()` (timing ou timeline). Sinon la minification la fusionne en un raccourci `animation` invalide.
- **Pas de kanji ni de pastiche** : la référence japonaise passe par la retenue, pas par des signes culturels plaqués.

### Décembre 2026 — phase 1 BLOC NOMADE

- **Contenus** : collection `bloc` (`src/content/bloc/*.md`), une entrée par page. `concept` → `/bloc-nomade/`, les autres → `/bloc-nomade/<id>/`. Le schéma (`src/content.config.ts`) borne `seoTitle` et `description` : le build échoue au-delà.
- **Textes** : rédigés uniquement à partir du cahier des charges. « Clé en main », « 30 minutes », les prix et le leasing ne sont pas publiés. La promesse est dans `src/data/bloc-specs.ts` (`showTurnkeyPromise: false`).
- **Fiche technique** : aucune valeur confirmée, donc seule une mention « en cours de finalisation » s'affiche.
- **Formulaire de devis** :
  - déclaré à Netlify Forms dans le HTML statique, mais il poste vers la fonction `netlify/functions/devis.mts` (`/api/devis`) ;
  - la fonction valide côté serveur avec les mêmes règles que le navigateur (`src/lib/forms/devis.ts`), puis transmet à Netlify Forms (POST `/` avec `form-name=devis`) ;
  - sans JavaScript, la validation native du navigateur et la validation serveur s'appliquent.
- **CSP** : `vite.build.assetsInlineLimit: 0`, aucun script en ligne. Ne pas réactiver l'inlining.
- **Tests** : `npm test` (runner natif de Node, TypeScript sans compilation). Les fichiers partagés avec les tests doivent rester en TypeScript « effaçable » : pas d'`enum`, pas de `namespace`.

### Décembre 2026 — phase 2 MASTERCLASS

- **Contenus** : collection `masterclass` (`src/content/masterclass/*.md`), une fiche par atelier → `/masterclass/<id>/`. Durée, tarif, niveau, lieu et lien Luma sont `null` tant que le client ne les a pas confirmés ; seuls les champs renseignés s'affichent. Les tarifs de travail (50 € / 2 h, 70 € / 3 h) ne sont pas publiés.
- **Dates** : `sessions` (date ISO avec fuseau obligatoire, lien Luma et lieu propres à la session en option). Une session passée disparaît au build suivant : prévoir un rebuild régulier (build hook planifié) dès que des dates existent.
- **Réservation** : bouton par session vers Luma (nouvel onglet, `rel="noopener"`, `data-track="luma_click"`). Sans date : « Dates à venir » et lien de contact (page contact si `ready`, sinon e-mail du site, sinon aucun lien).
- **JSON-LD `Event`** : uniquement pour une session à venir, affichée, avec un lieu. `offers` seulement si un lien de réservation existe.
- **Fiche d'exemple fictive** (`exemple-atelier-date.md`, `draft: true`) : construite en local, en CI et en prévisualisation pour vérifier le rendu daté ; jamais construite en production (`CONTEXT=production`), toujours en `noindex`, hors sitemap et hors grilles.
- **Vente de café aux participants** : texte dans `src/data/masterclass.ts`, masqué (`showCoffeeOffer: false`) tant que le client ne l'a pas validé.
- **Fonctions pures** (formats de date, durée, prix, lieu, sessions à venir) dans `src/lib/masterclass-format.ts`, testées par `npm test`.

### Décembre 2026 — phase 3 SHOP

- **Doc Shopify consultée le 6 décembre 2026** (shopify.dev) : dernière version stable de l'API Storefront **2026-10** (2027-01 en release candidate, stable le 1er janvier 2027). `SHOPIFY_API_VERSION` est obligatoire et doit être une version stable.
- **Authentification** : jeton privé (`Shopify-Storefront-Private-Token`, + `Shopify-Storefront-Buyer-IP` pour le trafic acheteur) au build et dans les fonctions ; repli sur le jeton public, puis sur l'accès sans jeton (produits, collections, panier).
- **Panier côté serveur** : la doc impose de ne jamais exposer la clé secrète contenue dans l'identifiant de panier (`<token>?key=<secret>`). Le panier passe donc par la fonction `netlify/functions/panier.mts` (`/api/panier`) ; l'identifiant vit dans un cookie `__Host-` HttpOnly, Secure, SameSite=Lax. Le navigateur ne reçoit qu'une vue sans identifiant. Écritures : même origine et JSON exigés. Interprétation de « identifiant de panier conservé côté navigateur » du brief.
- **Checkout** : l'URL est redemandée au moment du clic (recommandation Shopify), puis navigation vers le checkout hébergé.
- **Catalogue** : généré au build (`src/lib/shop.ts`) pour les collections de lancement de `src/data/shop.ts` (`cafes`, `extraction-douce`, `equipement`, `kits` : handles à créer tels quels dans Shopify). Une URL par produit, sous sa première collection de lancement. Si Shopify échoue au build, le build échoue et Netlify garde le déploiement précédent.
- **Prix et stock frais** : `netlify/functions/produit.mts` (`/api/produit`, cache CDN 60 s) ; en cas d'échec, les données du build restent affichées.
- **Rebuild** : webhook Shopify signé (HMAC vérifié) → `netlify/functions/shopify-webhook.mts` (`/api/shopify/webhook`) → `NETLIFY_BUILD_HOOK_URL`. Variable ajoutée : `SHOPIFY_WEBHOOK_SECRET`.
- **Sans boutique** : hors production, catalogue d'exemple fictif (`src/lib/shopify/fixtures.ts`), bandeau « Exemple fictif », `noindex`, `/shop/` hors sitemap ; en production, « La boutique ouvre prochainement », ni panier ni fiches.
- **Panier sans JavaScript** : impossible (message `noscript`) ; accepté, le brief autorise le JavaScript pour le panier.
- **Images** : CDN Shopify en WebP (`srcset` 400/800/1200, dimensions explicites). Texte alternatif manquant dans Shopify : repli sur le nom du produit et avertissement au build (pas d'échec, pour ne pas bloquer une mise à jour de catalogue).
- **CSP** : `img-src` autorise `https://cdn.shopify.com` ; `connect-src` reste `'self'`.
- **À faire en phase 4** : lien de la fiche produit vers le guide associé.

### Décembre 2026 — phase 4 Contenus

- **Coordonnées** : e-mail public `creagroupecoffee@gmail.com` (fourni par le client), dans `src/config/site.ts`. Téléphone, adresse et réseaux restent vides.
- **Photos du client** : registre unique `src/data/photos.ts` (clé → image + texte alternatif factuel), fichiers dans `src/assets/photos/` (captures d'écran recadrées). Composant `Photo` : AVIF/WebP, dimensions explicites, différé sauf en-tête. Les contenus y renvoient par `photo: <clé>`. La photo n° 14 (dégustation, capture avec interface, aspect d'image générée) n'est pas utilisée. Droits d'utilisation à confirmer.
- **Logo Bloc Nomade** : signe redessiné en SVG (`BlocMark`, grille 3 × 4) dans la sous-navigation Bloc ; le badge « Bring life on call » sert d'image Open Graph des pages Bloc (`public/og/bloc-nomade.png`). Pas de logo KAFCA fourni : rien d'inventé.
- **Coffrets fève (Expérience, Essentiel)** : montrés comme visuels éditoriaux sur À propos ; les produits eux-mêmes (prix, stock) se créent dans Shopify.
- **Pages à compléter** : légal (`complete`), guides (`relu`), À propos (`about.story`). Tant qu'elles ne sont pas validées : bandeau `data-incomplete`, `noindex`, hors sitemap (`astro.config.mjs`), contrôlé par l'audit.
- **Légal** : collection `legal`, URL à la racine. Seul ce qui décrit le fonctionnement réel est rédigé (cookie `__Host-kafca-panier`, stockage local du compteur, Netlify, Shopify, Luma). Adresse de Netlify non publiée : les sources publiques divergent, à reprendre du contrat. **Pas de bandeau cookies** tant qu'aucun traceur non essentiel n'existe ; à ajouter avec l'outil de mesure.
- **Contact** : formulaire avec objet (shop, bloc, masterclass, autre) → fonction `/api/contact` → formulaire Netlify `contact-<objet>` (déclarations cachées dans la page). Le devis Bloc garde son formulaire.
- **Guides** : collection MDX (`@astrojs/mdx`), trois recettes rédigées avec des repères usuels (V60, Chemex, mouture), `relu: false`. Maillage : `atelier` (référence masterclass), `produits` (handles Shopify, TODO client) ou repli sur `collections`. Fiche produit → guides associés ; fiche atelier → guides qui y renvoient. JSON-LD `Article` sans auteur nommé.
- **Accueil** : atelier mis en avant (prochaine date, sinon premier atelier) et un produit par collection de lancement.

### Décembre 2026 — phase 5 Recette et mouvement

- **Mouvement « encre »**, 100 % CSS, découpage au build par `SplitText` (mots pour les titres, lettres pour le décoratif) :
  - h1 qui émergent mot à mot de la brume, puis filet d'encre (sand) tracé sous l'italique ;
  - italiques des h2 dévoilés d'un coup de pinceau au défilement, étiquettes dévoilées de même ;
  - manifeste de l'accueil qui s'encre mot à mot (départ #8a857d, contraste AA grand texte maintenu) ;
  - grande phrase « du grain au geste » qui dérive avec le défilement (décor, `aria-hidden`) ;
  - signature du pied de page : les lettres du nom montent une à une ;
  - texte vertical du hero goutte à goutte, vague lettre par lettre au survol du menu.
- **Garde-fous** : en mode lettre, le texte lisible est doublé en `sr-only` ; un parent `overflow: clip` (jamais `hidden`) pour les éléments en `view()`, sinon la timeline devient inactive.
- **Recette** : `npm run recette` (Playwright, hors CI, sur `npm run preview`) et `npm run todo:client` (génère `TODO-CLIENT.md`). Rapport dans `RECETTE.md`.

### Décembre 2026 — badge Bloc, À propos et guides

- **Badge Bloc Nomade** (`BlocBadge`) : anneau « Bring life on call » découpé dans l'image du client (`src/assets/brand/bloc-anneau.png`, utilisé comme masque CSS, couleur = `currentColor`) autour du signe `BlocMark` animé (carrés allumés un à un, anneau en rotation très lente). En tête des pages Bloc et du devis ; signe devant « Bloc Nomade » sur la carte de l'accueil.
- **À propos** : approche qui s'encre mot à mot (`ink-words`, texte ≥ 24 px pour l'AA), grands numéros qui montent (`rise-line`), filets tracés, bandeau qui dérive, coffret en parallaxe douce (`float`).
- **Guides** : classe `prose-motion` sur le texte MDX : intertitres au pinceau précédés d'un filet sand, étapes en grands chiffres qui entrent une à une, lignes de tableau en fondu ; cartes de l'index révélées ; bandeau « ratio · mouture · température · temps ».
- **Page contact supprimée** (décision de la consultante : le devis Bloc suffit) : page, formulaire, fonction `/api/contact` et tests retirés, lien retiré de la navigation. Les ateliers sans date renvoient vers l'e-mail du site. Cela remplace la page `/contact/` de la section 4 et le formulaire « objet » de la section 6.
- **Italiques des h2 sur plusieurs lignes** : le pinceau passe par un masque (`wipe-mask`, `mask-size`) et non par `clip-path`, qui ne découpe que la première ligne d'un élément en ligne.

### Décembre 2026 — Merch Bloc Nomade

- **Rubrique « Merch shop »** sur `/bloc-nomade/` (entre la fiche technique et la FAQ) : veste de travail, t-shirt, emblème « nomade family », visuel « Drink », photo « Bring life on call ». Visuels du client (maquettes) dans le registre `src/data/photos.ts` (clés `merch-*`).
- **Pas de vente** tant que le client n'a fourni ni prix, ni tailles, ni articles Shopify : galerie seule. `src/data/merch.ts` → `shopUrl` affiche le lien d'achat une fois renseigné.

### Décembre 2026 — moins de texte, titres en gras

- **Titres en gras** : `h1`–`h3` en graisse 620 (Cormorant variable, aucun fichier de police ajouté), seconde ligne en italique en 520. Le texte courant reste léger.
- **Moins de texte, plus d'images** :
  - chapeaux raccourcis à une phrase ; corps Markdown des pages Bloc et des fiches atelier supprimés (le chapeau suffit) ;
  - résumés retirés des cartes d'activité et des cartes d'offres Bloc ;
  - accueil : photo dans le hero (le texte vertical décoratif est retiré, il chevauchait l'image), manifeste ramené à « Le grain, le geste, le moment partagé. » ;
  - À propos : piliers en une ligne, phrase d'approche retirée ;
  - fiche technique Bloc masquée tant qu'aucune valeur n'est confirmée (remplace la mention « en cours de finalisation »).
- **Photos à la place des blocs gris** : offres Bloc (photo de chaque offre ; location → `merch-bring-life`, vente → `merch-drink`), atelier espresso → `latte`, guide Chemex → `carafe`.
- Les guides et les pages légales gardent leur texte (recettes et obligations).

### Décembre 2026 — typographie des titres

- **Référence** : Confiture Parisienne (titres en ITC Avant Garde Gothic Bold, police sous licence payante). Équivalent libre retenu : **Montserrat** variable (Fontsource), qui remplace Cormorant Garamond. Deux familles : Montserrat (titres) + Inter (texte).
- **Titres petits et gras** : `h1`–`h3` en 700, seconde ligne en italique 600 ; échelle réduite (`--text-display` 1,9 → 3 rem, `--text-title` 1,6 → 2,5 rem, `--text-subtitle` 1,25 → 1,6 rem), interlettrage légèrement resserré. Les tailles en dur des éléments en `font-display` ont été réduites d'environ 25 %.
- **Accueil** : le h1 devient simplement « Le café de spécialité. ».
- Cela remplace le « serif fin » de la direction artistique « finesse japonaise » ; le reste (vide, filets, mouvement) est conservé.

### Décembre 2026 — nom KAFFKA, domaine kaffka.shop, Montserrat partout

- **Nom de marque validé : KAFFKA** (et non plus KAFCA). Domaine acheté par la consultante : **https://www.kaffka.shop** (`site.url` dans `src/config/site.ts` ; à reporter dans `PUBLIC_SITE_URL` sur Netlify). Le nom reste lu depuis `site.name` : aucune page ne l'écrit en dur. Identifiants techniques renommés aussi (cookie `__Host-kaffka-panier`, stockage `kaffka:panier:compte`, événements `kaffka:*`, classe `.prose-kaffka`, paquet `kaffka-site`).
- **Une seule famille** : Montserrat pour les titres et le texte courant (Inter retiré).
- **Grand titre** : seul le h1 de l'accueil utilise `--text-display` (2,6 → 6,25 rem) ; les autres titres restent petits et gras.
- Les mentions « KAFCA » plus haut dans ce brief sont historiques.

### Décembre 2026 — DA pop rétro, orientée vente

Demande de la consultante : le site doit vendre (e-commerce en avant), sans italique, avec une vibe pop et rétro.

- **Palette** (`src/styles/global.css`) :
  - paper `#fff8ec`, washi `#fdebd0`, ink `#161412`, ink-muted `#4d463e`, line `#e8d9bf` ;
  - couleurs pop : tangerine `#ff6b2c` (orange de la veste merch), sky `#bfe0f7` (bleu du visuel « Drink »), sun `#ffd23f` ;
  - accent texte `#b8441a` ; cartes arrondies (`--radius-card` 1,25 rem).
- **Aucun italique** : `em, i { font-style: normal }`. La seconde ligne des titres est soulignée d'un surligneur jaune (sun) qui se trace.
- **Composants** :
  - boutons pilule `btn-pop` (orange) et `btn-line`, bordure encre et ombre portée franche ; dans les zones sombres, classe `on-dark` (ombre et focus en jaune) ;
  - pastilles `sticker` ; visuels encadrés `media-frame` ;
  - bandeau défilant `Marquee` (CSS, en pause au survol, arrêté en mouvement réduit) ;
  - tuiles `CategoryTiles` (photo et couleur définies dans `launchCollections`, `src/data/shop.ts`).
- **Parcours d'achat** :
  - lien Shop en pastille dans l'en-tête ;
  - accueil ordonné pour la vente : hero « Acheter », catégories, sélection produits, réassurance, puis Bloc Nomade et Masterclass. Cet ordre remplace la priorité BLOC d'abord pour l'accueil ;
  - ajout direct au panier depuis les cartes produit à variante unique (`src/scripts/quick-add.ts`) ; prix en pastille sur l'image ;
  - « Ajouter au panier » en `btn-pop`.
- **Réassurance factuelle uniquement** : torréfacteurs nommés, paiement Shopify, guides. Pas de promesse de livraison, de délai ni de retour tant que le client ne les a pas fournis.
- **Pied de page** sombre (ink), signature en orange.

### Décembre 2026 — sans couleurs chaudes, plus d'appels à l'action

- **Jaune et orange retirés** (demande de la consultante). Palette : crème (paper, washi), encre, bleu ciel (sky `#bfe0f7`). Accent texte bleu profond `#1d5a85` (≈ 7:1). `btn-pop`, surligneur des titres, signature du pied de page et pastilles passent en bleu ciel. Cela remplace tangerine et sun de l'entrée précédente.
- **Menu, page en cours** : pastille bleue bordée d'encre sur le lien actif (desktop) et fond bleu (mobile), avec `aria-current`. Correctifs :
  - le soulignement ne s'affichait pas, car les lettres découpées sont en `inline-block` ;
  - « Shop » était toujours mis en avant ;
  - le menu mobile n'avait aucun repère ;
  - le chemin est normalisé avec un slash final.
- **Appels à l'action** :
  - bouton principal dans l'en-tête et dans le menu mobile : `salesCta()` (`src/lib/shop.ts`) renvoie « Acheter » si la boutique a des produits, sinon « Demander un devis » ;
  - bouton « Demander un devis » dans l'en-tête de chaque page Bloc ;
  - « Choisir un atelier » sur Masterclass ;
  - « Voir les cafés » sur la boutique ;
  - bandeau `CtaBand` en fin d'accueil, d'À propos, de l'index des guides et de chaque guide.

### Décembre 2026 — trois couleurs, blanc et bleu Klein, sans contour ni ombre

- **Trois couleurs, pas plus** (`src/styles/global.css`) :
  - paper `#ffffff` (fond) ;
  - ink `#111111` (texte) ;
  - brand `#002fa7` (bleu Klein), avec `on-brand` `#ffffff` pour le texte posé sur le bleu.
- Toutes les autres teintes (washi, sky, placeholder, line, ink-muted) sont **dérivées** par `color-mix` du bleu ou de l'encre : changer ces trois valeurs change tout le site. Seule exception : `error`, réservée aux erreurs de formulaire. Bloc Nomade suit la même palette.
- **Ni contour ni ombre** :
  - boutons en aplat (`btn-pop` bleu, `btn-line` teinte claire), pastilles, visuels, tuiles et cartes sans bordure ;
  - en-tête séparé par un filet fin.
- **Titres** : la seconde partie est en bleu, avec un trait fin qui se trace.
- **Aplats bleus** : pied de page, bandeau défilant, `CtaBand` (classe `on-dark` : boutons blancs, focus blanc).
- **Aperçus des palettes** comparées (5465ff, 5aa9e6, 03045e/0077b6) : générés en surchargeant les trois variables. 5aa9e6 échoue au contraste AA pour du texte sur blanc.
- Remplace les palettes des deux entrées précédentes.

### Décembre 2026 — blanc et bleu Klein subtil, sobriété e-commerce

Références de la consultante : Apple et Fève Coffee (sobre, orienté achat). Les palettes pastel et les autres bleus ont été présentés en aperçu, non retenus.

- **Le bleu Klein ne sert qu'à l'action** :
  - boutons principaux (`btn-pop`) ;
  - page en cours du menu (pastille bleu très clair, texte bleu) ;
  - compteur du panier, repères de la réassurance.
- **Surfaces** : blanc, et un gris très clair tiré de l'encre (`washi`, 4 %) pour le pied de page, les cartes, les tuiles, les bandeaux d'action et les boutons secondaires. Plus aucun grand aplat bleu.
- **Boutons** : pilule en aplat, casse normale, 15 px, graisse 600 ; ni contour ni ombre.
- **Titres** : seconde partie en gris (`ink-muted`), sans soulignement.
- **Retirés** :
  - bandeau défilant (`Marquee`) ;
  - pastille ronde inclinée du hero ;
  - étiquettes en pastille remplacées par des étiquettes texte (`eyebrow`).
- Signature du pied de page en gris très clair.
- Toujours trois couleurs (blanc `#ffffff`, encre `#111111`, bleu Klein `#002fa7`), le reste dérivé. Remplace les choix de couleurs des entrées précédentes.

### Contrôles automatiques

`npm run audit:seo` analyse le site généré (`dist/`) et fait échouer la CI si une page ne respecte pas la section 5 :

- `h1` unique ; `title` et description présents et uniques ;
- canonical absolue ; Open Graph et Twitter Card ;
- fil d'Ariane et `BreadcrumbList` hors accueil ;
- `alt` sur toutes les images ; JSON-LD valide ;
- liens internes existants, avec slash final ;
- `FAQPage` uniquement si chaque question et réponse est visible ;
- `Service` et lien vers le devis sur chaque page BLOC ;
- `noindex` sur les pages `/merci/` ;
- un libellé pour chaque champ de formulaire ;
- `Event` uniquement sur une fiche atelier, avec date visible, lieu et lien de réservation présent dans la page ;
- chaque fiche atelier propose un lien Luma ou la mention « Dates à venir » ;
- `rel="noopener"` sur les liens `target="_blank"` ;
- fiches d'exemple en `noindex` et hors sitemap ; en mode indexable, aucune page `noindex` dans le sitemap ;
- `Product` sur chaque fiche produit et seulement là, avec des `Offer` complètes dont le prix est affiché ;
- pages `data-incomplete` en `noindex` et hors sitemap ;
- guides : `Article` et lien vers un atelier ou un produit (avertissement si une fiche produit n'a pas de guide).
