# En attente du client

Liste générée le 11 décembre 2026 par `npm run todo:client`. Ne pas modifier à la main : relancer la commande.

## Pages non publiables (noindex tant que non validées)

- [ ] `/cgv/` — texte légal à fournir puis `complete: true` (src/content/legal/cgv.md)
- [ ] `/confidentialite/` — texte légal à fournir puis `complete: true` (src/content/legal/confidentialite.md)
- [ ] `/cookies/` — texte légal à fournir puis `complete: true` (src/content/legal/cookies.md)
- [ ] `/mentions-legales/` — texte légal à fournir puis `complete: true` (src/content/legal/mentions-legales.md)
- [ ] `/guides/chemex-ratio/` — à relire puis `relu: true` (src/content/guides/chemex-ratio.mdx)
- [ ] `/guides/recette-v60/` — à relire puis `relu: true` (src/content/guides/recette-v60.mdx)
- [ ] `/guides/regler-sa-mouture/` — à relire puis `relu: true` (src/content/guides/regler-sa-mouture.mdx)
- [ ] `/a-propos/` — histoire à fournir (`story` dans src/data/about.ts)
## Masterclass : informations manquantes

- [ ] `src/content/masterclass/espresso-a-la-maison.md` — durée, tarif, niveau, lieu, lien Luma, dates
- [ ] `src/content/masterclass/slow-coffee-v60-chemex.md` — durée, tarif, niveau, lieu, lien Luma, dates
## Contenus prêts mais masqués

- [ ] Promesse « clé en main, 30 minutes… » masquée (`showTurnkeyPromise` dans src/data/bloc-specs.ts)
- [ ] Vente de café aux participants masquée (`showCoffeeOffer` dans src/data/masterclass.ts)
## Marqueurs TODO(client) dans le code et les contenus

### `src/config/site.ts`

- [ ] L36 — nom de marque non validé (disponibilité à vérifier).
- [ ] L38 — baseline de travail, reprise du cahier des charges.
- [ ] L56 — remplacer le bloc gris par un visuel validé.
- [ ] L87 — téléphone. Champs vides = non affichés.
- [ ] L94 — adresse publique. LocalBusiness uniquement si confirmée.
- [ ] L102 — URL complètes des réseaux sociaux. Vides = non affichés.

### `src/content.config.ts`

- [ ] L164 — `ci-dessous.` : renseigner les handles une fois le catalogue créé.

### `src/content/bloc/formation.md`

- [ ] L3 — durée, format, programme détaillé, tarif.

### `src/content/bloc/location.md`

- [ ] L3 — durées, tarifs, conditions de location et garanties.

### `src/content/bloc/vente.md`

- [ ] L3 — prix, configuration retenue, garanties, financement/leasing (à l'étude, non publié).

### `src/content/legal/cgv.md`

- [ ] L9 — `À compléter —` : texte complet des conditions générales de vente, à faire rédiger ou valider par un conseil juridique. Les rubriques ci-dessous servent de plan.
- [ ] L13 — `À compléter —` : identité de la structure qui vend (celle des mentions légales) et coordonnées du service client.
- [ ] L17 — `À compléter —` : description des produits proposés et conditions de disponibilité.
- [ ] L21 — `À compléter —` : prix en euros, taxes incluses ou non, frais de livraison en sus.
- [ ] L27 — `À compléter —` : étapes de la commande, moyens de paiement acceptés, confirmation de commande.
- [ ] L31 — `À compléter —` : zones de livraison, transporteurs, frais et délais.
- [ ] L35 — `À compléter —` : délai et modalités de rétractation, produits exclus le cas échéant, modèle de formulaire de rétractation.
- [ ] L39 — `À compléter —` : garantie légale de conformité et garantie des vices cachés, dans les termes exigés par le Code de la consommation.
- [ ] L43 — `À compléter —` : traitement des réclamations, médiateur de la consommation désigné et droit applicable.

### `src/content/legal/confidentialite.md`

- [ ] L11 — `À compléter —` : identité de la structure responsable du traitement (celle des mentions légales) et, le cas échéant, contact du délégué à la protection des données.
- [ ] L29 — `À compléter —` : finalités et base légale du traitement des commandes, en cohérence avec les conditions générales de vente et la politique de confidentialité de la boutique Shopify.
- [ ] L42 — `À compléter —` : garanties encadrant les transferts hors de l’Union européenne (clauses contractuelles types, certification Data Privacy Framework) à vérifier dans les contrats Netlify et Shopify.
- [ ] L46 — `À compléter —` : durée de conservation des demandes de devis, puis des données clients et de commande.

### `src/content/legal/cookies.md`

- [ ] L32 — `À compléter —` : relecture de cette page avec le conseil juridique de la structure éditrice.

### `src/content/legal/mentions-legales.md`

- [ ] L11 — `À compléter —` : dénomination sociale, forme juridique, capital social, adresse du siège, numéro RCS ou SIREN, numéro de TVA intracommunautaire.
- [ ] L15 — `À compléter —` : nom et qualité du directeur ou de la directrice de la publication.
- [ ] L21 — `À compléter —` : adresse postale et téléphone de l’hébergeur, à reprendre du contrat Netlify en vigueur au moment de la mise en ligne.
- [ ] L27 — `À compléter —` : titulaire des droits sur les textes, logos et visuels du site, et conditions de réutilisation.
- [ ] L31 — `À compléter —` : auteurs des photographies et autorisations d’utilisation (notamment pour les visuels de paquets de café fournis par les torréfacteurs).

### `src/content/masterclass/espresso-a-la-maison.md`

- [ ] L3 — durée, tarif, niveau, lieu, dates, lien Luma,

### `src/content/masterclass/slow-coffee-v60-chemex.md`

- [ ] L3 — durée, tarif, niveau, lieu, dates, lien Luma,

### `src/data/about.ts`

- [ ] L5 — histoire, fondateurs, valeurs et démarche de sourcing.

### `src/data/bloc-specs.ts`

- [ ] L6 — tant qu'elles ne sont pas confirmées : une valeur `null`
- [ ] L28 — `Machine espresso`
- [ ] L29 — `Moulin`
- [ ] L30 — `Gestion de l’eau` : réservoirs, filtration, pompe, évacuation, autonomie
- [ ] L31 — `Électricité` : puissance requise
- [ ] L32 — `Dimensions`
- [ ] L33 — `Poids`
- [ ] L34 — `Mobilité`
- [ ] L35 — `Temps d’installation` : temps réel mesuré
- [ ] L36 — `Équipements intégrés` : rinçage, bac, égouttoir, réfrigération…

### `src/data/merch.ts`

- [ ] L8 — mise en vente du merch (articles Shopify, prix, tailles)

### `src/data/photos.ts`

- [ ] L9 — confirmer les droits d'utilisation de chaque photo

### `src/data/shop.ts`

- [ ] L6 — `(/shop/<handle>/).` : créer ces collections dans Shopify avec

### `src/lib/seo/index.ts`

- [ ] L65 — ajouter `logo` quand le logo définitif est fourni.

### `src/pages/a-propos.astro`

- [ ] L135 — `<strong>À compléter —` : : l’histoire de la marque, les personnes

### `src/styles/global.css`

- [ ] L33 — valeurs à remplacer par l'identité BLOC NOMADE.
