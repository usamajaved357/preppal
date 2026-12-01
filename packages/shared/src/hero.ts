/**
 * Homepage hero: the photo slideshow and the headline beside it. Editable in Admin → Storefront and
 * stored in the `settings` table (keys heroSlides / heroKicker / heroTitle / heroText), so no migration.
 */
export const HERO_FOCUS = ['center', 'top', 'bottom', 'left', 'right'] as const;
export type HeroFocus = (typeof HERO_FOCUS)[number];

export const MAX_HERO_SLIDES = 12;

export interface HeroSlide {
  id: string;
  /** "/images/…" (static), an R2 key ("hero/<uuid>.webp") or a full https URL. */
  image: string;
  alt: string;
  /** Small label above the caption, e.g. "Karahi night". */
  tag: string;
  caption: string;
  /** Which part of the photo stays in view when the frame crops it (phones crop the sides). */
  focus: HeroFocus;
  isActive: boolean;
}

/** What the storefront receives: ready-to-use URLs. */
export interface PublicHeroSlide {
  id: string;
  src: string;
  /** Present when the image host can serve several widths (e.g. Unsplash). */
  srcSet?: string;
  alt: string;
  tag: string;
  caption: string;
  focus: HeroFocus;
}

export interface PublicHero {
  kicker: string;
  /** Line breaks ("\n") are kept on the storefront. */
  title: string;
  text: string;
  slides: PublicHeroSlide[];
}

const UNSPLASH = 'https://images.unsplash.com/photo-';

/** Builds src + srcSet for an absolute image URL. Unsplash can resize on the fly; other hosts get one size. */
export function heroSources(url: string): { src: string; srcSet?: string } {
  if (!url.startsWith(UNSPLASH)) return { src: url };
  const base = url.split('?')[0];
  const at = (w: number) => `${base}?auto=format&fit=crop&q=78&w=${w}`;
  return { src: at(1400), srcSet: `${at(800)} 800w, ${at(1400)} 1400w, ${at(2000)} 2000w` };
}

const slide = (id: string, photo: string, alt: string, tag: string, caption: string): HeroSlide => ({
  id,
  image: `${UNSPLASH}${photo}`,
  alt,
  tag,
  caption,
  focus: 'center',
  isActive: true,
});

/** Starter slides (free Unsplash License photos). The owner can replace them from the admin. */
export const DEFAULT_HERO_SLIDES: readonly HeroSlide[] = [
  slide(
    'karahi',
    '1694579740719-0e601c5d2437',
    'Chicken karahi simmering with fresh coriander',
    'Karahi night',
    'Your karahi, minus the prep work',
  ),
  slide(
    'kabab',
    '1555939594-58d7cb561ad1',
    'Grilled kababs and vegetables on a platter',
    'Kabab base',
    'Kababs ready for the grill in minutes',
  ),
  slide(
    'curry',
    '1596797038530-2c107229654b',
    'Red curry in a black pan topped with coriander',
    'Masala bases',
    'Slow-cooked taste without the slow prep',
  ),
  slide(
    'paste',
    '1742599361539-f096753d1100',
    'Creamy chicken curry with green chillies',
    'Fresh paste',
    'Ginger-garlic paste, ground every morning',
  ),
  slide(
    'daal',
    '1512010151537-2cf5c638ad51',
    'Daal in a clay handi with fried garnish',
    'Ghar ka khana',
    'Comfort food, ready when you are',
  ),
  slide(
    'spices',
    '1596040033229-a9821ebd058d',
    'Whole spices arranged on a white table',
    'Measured spices',
    'The right masala, every single time',
  ),
  slide(
    'ginger',
    '1495461199391-8c39ab674295',
    'Fresh ginger and turmeric on a wooden board',
    'Peeled & chopped',
    'Peeled, chopped and ready for the pan',
  ),
  slide(
    'dinner',
    '1768179669433-bd9d52949c20',
    'Chicken curry with rice and salad',
    'Dinner, sorted',
    'From our kitchen to your handi, next day',
  ),
];

export const DEFAULT_HERO_TEXT = {
  heroKicker: 'Your meal, simplified',
  heroTitle: 'Stop chopping.\nStart cooking.',
  heroText:
    'We handle all the prep — fresh ginger-garlic paste, peeled garlic, masala bases and marinated meats, made the morning of delivery.',
} as const;
