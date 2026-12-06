/**
 * Photos fournies par le client (décembre 2026), avec leur texte alternatif.
 *
 * Un seul endroit pour les visuels éditoriaux : les contenus (bloc,
 * masterclass, guides) et les pages y font référence par leur clé.
 * Les textes alternatifs décrivent ce que l'on voit, sans rien affirmer
 * qui ne soit visible (pas d'origine, de prix ni de lieu).
 *
 * TODO(client) : confirmer les droits d'utilisation de chaque photo
 * (en particulier les visuels de paquets Ministerio del Café et fève).
 */
import type { ImageMetadata } from 'astro';
import baristaV60 from '@/assets/photos/barista-v60-comptoir.jpg';
import coffretEssentiel from '@/assets/photos/coffret-feve-essentiel.jpg';
import coffretExperience from '@/assets/photos/coffret-feve-experience.jpg';
import cupping from '@/assets/photos/cupping-ministerio.jpg';
import latte from '@/assets/photos/latte-versement-gobelet.jpg';
import caturraCreme from '@/assets/photos/ministerio-nicaragua-caturra-84-creme.jpg';
import caturra from '@/assets/photos/ministerio-nicaragua-caturra-84.jpg';
import pacamara89 from '@/assets/photos/ministerio-nicaragua-pacamara-89.jpg';
import pacamara90 from '@/assets/photos/ministerio-nicaragua-pacamara-90.jpg';
import v60GrosPlan from '@/assets/photos/v60-versement-gros-plan.jpg';
import v60 from '@/assets/photos/v60-versement.jpg';
import carafe from '@/assets/photos/versement-carafe-verre.jpg';
import merchBringLife from '@/assets/photos/merch-bring-life-on-call.jpg';
import merchEmbleme from '@/assets/photos/merch-embleme-nomade-family.jpg';
import merchTshirt from '@/assets/photos/merch-tshirt-blanc.jpg';
import merchVeste from '@/assets/photos/merch-veste-orange.jpg';
import merchDrink from '@/assets/photos/merch-visuel-drink.jpg';

export interface Photo {
  src: ImageMetadata;
  alt: string;
}

export const photos = {
  'barista-v60': {
    src: baristaV60,
    alt: 'Un barista verse l’eau d’une bouilloire à col de cygne sur un V60, derrière un comptoir de café',
  },
  'coffret-essentiel': {
    src: coffretEssentiel,
    alt: 'Coffret de café fève, gamme Essentiel, sur fond clair',
  },
  'coffret-experience': {
    src: coffretExperience,
    alt: 'Coffret de café fève, gamme Expérience, sur fond clair',
  },
  cupping: {
    src: cupping,
    alt: 'Dégustation en bols : deux cuillères goûtent le café, un paquet Ministerio del Café en arrière-plan',
  },
  latte: {
    src: latte,
    alt: 'Lait versé depuis un pichet en inox dans un café servi en gobelet',
  },
  'ministerio-caturra-creme': {
    src: caturraCreme,
    alt: 'Paquet de café Ministerio del Café, Nicaragua Caturra, illustration noir et blanc',
  },
  'ministerio-caturra': {
    src: caturra,
    alt: 'Paquet de café Ministerio del Café, Nicaragua Caturra, posé dans la lumière',
  },
  'ministerio-pacamara-89': {
    src: pacamara89,
    alt: 'Paquet de café Ministerio del Café, Nicaragua Pacamara, mentions en rouge',
  },
  'ministerio-pacamara-90': {
    src: pacamara90,
    alt: 'Paquet de café Ministerio del Café, Nicaragua Pacamara, mentions dorées',
  },
  'v60-gros-plan': {
    src: v60GrosPlan,
    alt: 'Gros plan d’un filet d’eau versé dans un dripper V60 en verre posé sur sa carafe',
  },
  v60: {
    src: v60,
    alt: 'Café filtre préparé au V60 : la bouilloire verse, le café coule goutte à goutte dans la carafe',
  },
  carafe: {
    src: carafe,
    alt: 'Café versé d’une petite carafe en verre dans un verre, sur fond sombre',
  },
  // Merch Bloc Nomade (maquettes et visuels fournis par le client).
  'merch-veste': {
    src: merchVeste,
    alt: 'Veste de travail orange, face et dos : emblème « nomade family » sur la poche, illustration d’un barista et inscription « Bloc Nomade Coffee Solution » au dos',
  },
  'merch-tshirt': {
    src: merchTshirt,
    alt: 'T-shirt blanc, face et dos : emblème « nomade family » sur la poitrine, illustration d’un barista et inscription « Bloc Nomade Coffee Solution » au dos',
  },
  'merch-embleme': {
    src: merchEmbleme,
    alt: 'Emblème « nomade family » : visage aux yeux bandés traversé d’une flèche, surmonté d’un grain de café, avec l’inscription « roasting »',
  },
  'merch-drink': {
    src: merchDrink,
    alt: 'Visuel noir avec le mot « DRINK » en grandes lettres bleu clair, « by Bloc Nomade Family » et le badge « Bring life on call »',
  },
  'merch-bring-life': {
    src: merchBringLife,
    alt: 'Photo en noir et blanc d’une personne de dos au chapeau de paille, badge Bloc « Bring life on call » et mention « Coffee culture and roasting »',
  },
} satisfies Record<string, Photo>;

export type PhotoKey = keyof typeof photos;

export const PHOTO_KEYS = Object.keys(photos) as [PhotoKey, ...PhotoKey[]];
