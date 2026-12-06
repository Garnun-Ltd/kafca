/**
 * Collections de contenu (brief section 3).
 * Règle n° 2 : aucun chiffre, prix ou caractéristique non fourni par le client.
 */
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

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
    visuals: z.array(z.object({ ratio: z.string(), alt: z.string() })).default([]),
  }),
});

export const collections = { bloc };
