import type { HeroFocus } from '@preppal/shared';

/**
 * Photo guide for homepage slides. On computers a slide fills the right half of the hero (about 16:10,
 * left edge fades into the green panel, caption bottom-left); on phones it is a near-square band, so the
 * sides get cropped. A 3:2 landscape photo with the dish in the middle works for both.
 */
export const HERO_PHOTO = {
  width: 1920,
  height: 1280,
  minWidth: 1600,
  /** Below this we refuse the photo: it would look blurry on every screen. */
  hardMinWidth: 900,
  maxMb: 15,
} as const;

export const PHOTO_TIPS = [
  { title: `${HERO_PHOTO.width} × ${HERO_PHOTO.height} px`, body: 'Landscape, 3:2. At least 1600 px wide.' },
  { title: 'Dish in the middle', body: 'Phones crop the sides — keep the food in the centre.' },
  { title: 'No text or logos', body: 'The site adds the caption. Text in photos gets cut off.' },
  { title: 'Bright & sharp', body: 'Daylight food shots work best. Avoid dark or blurry photos.' },
  { title: 'JPG, PNG or WebP', body: `Up to ${HERO_PHOTO.maxMb} MB. We compress it before upload.` },
] as const;

export const FOCUS_OPTIONS: { value: HeroFocus; label: string }[] = [
  { value: 'center', label: 'Centre' },
  { value: 'top', label: 'Top' },
  { value: 'bottom', label: 'Bottom' },
  { value: 'left', label: 'Left' },
  { value: 'right', label: 'Right' },
];

export const FOCUS_CLASS: Record<HeroFocus, string> = {
  center: 'object-center',
  top: 'object-top',
  bottom: 'object-bottom',
  left: 'object-left',
  right: 'object-right',
};

export type SizeCheck = { level: 'good' | 'warn' | 'bad'; message: string };

export function checkPhoto(width: number, height: number): SizeCheck {
  if (width < HERO_PHOTO.hardMinWidth)
    return {
      level: 'bad',
      message: `Too small (${width} × ${height} px). Use a photo at least ${HERO_PHOTO.minWidth} px wide.`,
    };
  if (height > width)
    return {
      level: 'warn',
      message: `Portrait photo (${width} × ${height} px) — top and bottom will be cut off. A landscape photo works better.`,
    };
  if (width < HERO_PHOTO.minWidth)
    return {
      level: 'warn',
      message: `${width} × ${height} px — may look soft on big screens. ${HERO_PHOTO.minWidth}+ px wide is better.`,
    };
  return { level: 'good', message: `${width} × ${height} px — great size.` };
}

/** Preview URL for a stored slide image (static path, R2 key or https URL). `width` sizes Unsplash images. */
export function slideSrc(image: string, width = 1000): string {
  if (image.startsWith('https://images.unsplash.com/'))
    return `${image.split('?')[0]}?auto=format&fit=crop&q=70&w=${width}`;
  if (image.startsWith('/') || image.startsWith('http')) return image;
  return `/api/img/${image}`;
}
