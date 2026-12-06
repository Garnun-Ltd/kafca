/**
 * Collections de contenu (brief section 3).
 * Règle n° 2 : aucun chiffre, prix ou caractéristique non fourni par le client.
 */
import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { PHOTO_KEYS } from './data/photos';

/** Photo fournie par le client (clé de src/data/photos.ts). */
const photo = z.enum(PHOTO_KEYS).optional();

const faqItem = z.object({
  question: z.string().min(5),
  answer: z.string().min(5),
});

/** Offres BLOC NOMADE : une entrée par page de la section. */
const bloc = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/bloc' }),
  schema: z.object({
    /** Ordre d'affichage dans la sous-navigation. */
    order: z.number().int(),
    /** Libellé court (sous-navigation, cartes). */
    label: z.string(),
    /** <title> sans la marque (le gabarit l'ajoute). ~45 caractères max. */
    seoTitle: z.string().max(52),
    /** Meta description unique. ~155 caractères max. */
    description: z.string().min(70).max(160),
    eyebrow: z.string(),
    /** h1, première ligne. */
    title: z.string(),
    /** h1, seconde ligne en italique. */
    titleItalic: z.string().optional(),
    /** Chapeau. */
    lead: z.string(),
    /** Résumé pour les cartes de la page concept. */
    summary: z.string(),
    /** Type de service pour le JSON-LD Service. */
    serviceType: z.string(),
    /** Contextes d'usage. */
    usages: z.array(z.string()).default([]),
    /** Ce qui est inclus. Vide = bloc masqué. */
    inclus: z.array(z.string()).default([]),
    /** FAQ visible. Vide = pas de FAQ ni de FAQPage. */
    faq: z.array(faqItem).default([]),
    /** Visuels à venir : proportion et texte alternatif prévu. */
    /** Photo d'en-tête et de carte. Absente = bloc gris « visuel à venir ». */
    photo,
    visuals: z.array(z.object({ ratio: z.string(), alt: z.string() })).default([]),
  }),
});

/** Lien de réservation : uniquement une page Luma (brief section 6). */
const lumaUrl = z
  .url()
  .refine((u) => ['lu.ma', 'luma.com', 'www.luma.com'].includes(new URL(u).hostname), {
    message: 'Le lien de réservation doit être une page Luma (lu.ma ou luma.com).',
  });

/** Date-heure ISO 8601 avec fuseau explicite, ex. 2027-03-14T10:00:00+01:00. */
const isoDateTime = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2})$/, {
    message: 'Date attendue au format 2027-03-14T10:00:00+01:00 (fuseau obligatoire).',
  });

const place = z.object({
  name: z.string(),
  streetAddress: z.string().optional(),
  postalCode: z.string().optional(),
  addressLocality: z.string(),
});

/** Ateliers MASTERCLASS : une fiche par atelier. */
const masterclass = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/masterclass' }),
  schema: z.object({
    /**
     * Fiche d'exemple fictive : construite en local, en CI et en
     * prévisualisation, JAMAIS en production. Toujours en noindex.
     */
    draft: z.boolean().default(false),
    order: z.number().int(),
    seoTitle: z.string().max(52),
    description: z.string().min(70).max(160),
    thematique: z.enum(['slow-coffee', 'espresso']),
    eyebrow: z.string(),
    title: z.string(),
    titleItalic: z.string().optional(),
    lead: z.string(),
    summary: z.string(),
    /** Champs à fournir par le client : null = non affiché. */
    durationMinutes: z.number().int().positive().nullable().default(null),
    priceEur: z.number().positive().nullable().default(null),
    level: z.string().nullable().default(null),
    place: place.nullable().default(null),
    /** Page Luma de l'atelier (repli si une session n'a pas son propre lien). */
    lumaUrl: lumaUrl.nullable().default(null),
    contenu: z.array(z.string()).default([]),
    materiel: z.array(z.string()).default([]),
    /** Sessions datées. Vide = « dates à venir », aucun balisage Event. */
    sessions: z
      .array(
        z.object({
          start: isoDateTime,
          end: isoDateTime.optional(),
          lumaUrl: lumaUrl.optional(),
          place: place.optional(),
        }),
      )
      .default([]),
    /** Photo d'en-tête et de carte. Absente = bloc gris « visuel à venir ». */
    photo,
    visuals: z.array(z.object({ ratio: z.string(), alt: z.string() })).default([]),
  }),
});

/**
 * Pages légales : gabarits à compléter par le client.
 * Tant que `complete` n'est pas vrai, la page est affichée avec ses blocs
 * « à compléter », en noindex et hors sitemap.
 */
const legal = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/legal' }),
  schema: z.object({
    order: z.number().int(),
    /** Libellé du pied de page et du fil d'Ariane. */
    label: z.string(),
    seoTitle: z.string().max(52),
    description: z.string().min(70).max(160),
    title: z.string(),
    /** Date de dernière mise à jour validée (AAAA-MM-JJ). */
    updated: z.iso.date().nullable().default(null),
    /** Le client a fourni et validé tout le texte. */
    complete: z.boolean().default(false),
  }),
});

/**
 * Guides et recettes (MDX). Maillage interne (brief section 5) : chaque guide
 * renvoie vers l'atelier lié et vers les produits concernés.
 * Tant que `relu` est faux : bandeau « à relire », noindex et hors sitemap.
 */
const guides = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/guides' }),
  schema: z.object({
    /** Relu et validé par le client : la page devient indexable. */
    relu: z.boolean().default(false),
    order: z.number().int(),
    seoTitle: z.string().max(52),
    description: z.string().min(70).max(160),
    eyebrow: z.string(),
    title: z.string(),
    titleItalic: z.string().optional(),
    lead: z.string(),
    /** Date de publication (AAAA-MM-JJ), affichée et reprise dans Article. */
    published: z.iso.date().nullable().default(null),
    photo,
    /** Atelier lié (fiche masterclass). */
    atelier: reference('masterclass').optional(),
    /**
     * Produits concernés : handles Shopify. Vide = produits des collections
     * ci-dessous. TODO(client) : renseigner les handles une fois le catalogue créé.
     */
    produits: z.array(z.string()).default([]),
    /** Collections de lancement concernées (src/data/shop.ts). */
    collections: z.array(z.enum(['cafes', 'extraction-douce', 'equipement', 'kits'])).default([]),
  }),
});

export const collections = { bloc, masterclass, legal, guides };
