import type { PhotoKey } from '@/data/photos';

/**
 * Configuration centrale du site KAFFKA.
 *
 * Règle n° 4 du brief : le nom de marque, le domaine, la baseline et les
 * réseaux sociaux vivent ICI et nulle part ailleurs. Aucune page ne doit
 * les écrire en dur.
 *
 * Les valeurs marquées « TODO » + « (client) » attendent une validation du client.
 */

export interface NavItem {
  label: string;
  href: string;
  /** Un lien n'est affiché que si sa page existe. */
  ready: boolean;
}

export interface Activity {
  /** Identifiant interne, sert aussi aux tokens de couleur. */
  id: 'bloc' | 'masterclass' | 'shop';
  name: string;
  href: string;
  /** Accroche courte affichée sous le nom (carte d'accueil). */
  tagline: string;
  /** Description d'une ou deux phrases (carte d'accueil). */
  summary: string;
  /** Texte du lien d'appel à l'action. */
  cta: string;
  /** Photo de la carte d'accueil (src/data/photos.ts). */
  photo?: PhotoKey;
}

export const site = {
  /** Nom de marque validé par la consultante (décembre 2026). */
  name: 'KAFFKA',
  /** Domaine acheté : URL canonique de production (PUBLIC_SITE_URL dans Netlify). */
  url: 'https://www.kaffka.shop',
  /** TODO(client) : baseline de travail, reprise du cahier des charges. */
  tagline: 'Specialty coffee · Brewing · Culture',
  /** Description par défaut, utilisée en repli pour la meta description. */
  description:
    'KAFFKA, l’écosystème du café de spécialité : boutique de cafés et de matériel, coffee shop mobile BLOC NOMADE et masterclasses autour des méthodes d’extraction.',
  /** Zone d'activité affichée en pied de page (brief section 1). */
  area: 'Paris · Île-de-France',
  locale: 'fr_FR',
  lang: 'fr',

  /**
   * Gabarit de <title>. %s est remplacé par le titre de la page.
   * L'accueil utilise son titre tel quel.
   */
  titleTemplate: '%s · KAFFKA',

  /**
   * Image Open Graph par défaut (1200 × 630).
   * TODO(client) : remplacer le bloc gris par un visuel validé.
   */
  defaultOgImage: {
    src: '/og/default.png',
    width: 1200,
    height: 630,
    alt: 'KAFFKA, café de spécialité',
  },

  /** Images Open Graph de section (1200 × 630), tirées des visuels du client. */
  ogImages: {
    bloc: {
      src: '/og/bloc-nomade.png',
      width: 1200,
      height: 630,
      alt: 'Logo Bloc Nomade : Bring life on call',
    },
    masterclass: {
      src: '/og/masterclass.jpg',
      width: 1200,
      height: 630,
      alt: 'Un barista prépare un café filtre au V60 derrière un comptoir',
    },
    guides: {
      src: '/og/guides.jpg',
      width: 1200,
      height: 630,
      alt: 'Filet d’eau versé dans un dripper V60 en verre',
    },
  },

  /** Coordonnées publiques. TODO(client) : téléphone. Champs vides = non affichés. */
  contact: {
    /** Fourni par le client (décembre 2026). */
    email: 'creagroupecoffee@gmail.com',
    phone: '',
  } as { email: string; phone: string },

  /** TODO(client) : adresse publique. LocalBusiness uniquement si confirmée. */
  address: null as null | {
    streetAddress: string;
    postalCode: string;
    addressLocality: string;
    addressCountry: string;
  },

  /** TODO(client) : URL complètes des réseaux sociaux. Vides = non affichés. */
  social: {
    instagram: '',
    linkedin: '',
    tiktok: '',
  } as Record<string, string>,

  /** Navigation principale (ordre du brief, section 4). */
  nav: [
    { label: 'Accueil', href: '/', ready: true },
    { label: 'Shop', href: '/shop/', ready: true },
    { label: 'Bloc Nomade', href: '/bloc-nomade/', ready: true },
    { label: 'Masterclass', href: '/masterclass/', ready: true },
    { label: 'À propos', href: '/a-propos/', ready: true },
  ] satisfies NavItem[],

  /** Liens secondaires du pied de page. */
  footerNav: [
    { label: 'Guides', href: '/guides/', ready: true },
    { label: 'Mentions légales', href: '/mentions-legales/', ready: true },
    { label: 'Confidentialité', href: '/confidentialite/', ready: true },
    { label: 'CGV', href: '/cgv/', ready: true },
    { label: 'Cookies', href: '/cookies/', ready: true },
  ] satisfies NavItem[],

  /**
   * Trois piliers affichés sous le hero de l'accueil.
   * Texte de travail tiré du cahier des charges (section 6), à relire.
   */
  pillars: [
    { title: 'Sélection', caption: 'Cafés de spécialité & matériel' },
    { title: 'Extraction', caption: 'Méthodes douces & espresso' },
    { title: 'Transmission', caption: 'Ateliers & savoir-faire' },
  ],

  /**
   * Les trois activités, dans l'ordre de priorité business du brief.
   * Textes de travail tirés du cahier des charges, à relire par le client.
   */
  activities: [
    {
      id: 'bloc',
      name: 'Bloc Nomade',
      href: '/bloc-nomade/',
      tagline: 'Coffee shop mobile',
      summary:
        'Un coffee shop compact qui s’installe là où vous recevez : événements, entreprises, salons et lancements.',
      cta: 'Découvrir Bloc Nomade',
      photo: 'latte',
    },
    {
      id: 'masterclass',
      name: 'Masterclass',
      href: '/masterclass/',
      tagline: 'Ateliers café',
      summary:
        'Slow coffee, V60, Chemex, espresso : des ateliers pour comprendre le café de spécialité et en maîtriser les gestes.',
      cta: 'Voir les ateliers',
      photo: 'barista-v60',
    },
    {
      id: 'shop',
      name: 'Shop',
      href: '/shop/',
      tagline: 'Cafés & matériel',
      summary:
        'Une sélection de cafés de spécialité et le matériel pour les préparer : extraction douce, équipement et kits.',
      cta: 'Entrer dans la boutique',
      photo: 'ministerio-pacamara-89',
    },
  ] satisfies Activity[],
} as const;

/** Liens de navigation dont la page existe. */
export const readyLinks = (items: readonly NavItem[]) => items.filter((i) => i.ready);

/** Réseaux sociaux renseignés, sous forme de liste d'URL. */
export const socialUrls = () => Object.values(site.social).filter((u) => u.length > 0);
