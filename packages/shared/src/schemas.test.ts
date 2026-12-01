import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from './constants';
import { heroSources } from './hero';
import { categoryDeleteQuerySchema, settingsSchema } from './schemas';

describe('settingsSchema', () => {
  it('accepts settings saved before the storefront controls existed', () => {
    const old = {
      cutoffHour: 23,
      deliveryByLabel: '5 PM',
      maxDaysAhead: 2,
      minOrderPkr: 0,
      whatsappNumber: '923285228505',
      instagramHandle: 'preppal.swl',
      alertEmails: [],
    };
    const parsed = settingsSchema.parse(old);
    expect(parsed.ordersPaused).toBe(false);
    expect(parsed.announcement).toBe('');
  });

  it('round-trips the defaults', () => {
    expect(settingsSchema.parse({ ...DEFAULT_SETTINGS, alertEmails: [] }).pauseMessage).toBe(
      DEFAULT_SETTINGS.pauseMessage,
    );
  });

  it('caps the announcement length', () => {
    const r = settingsSchema.safeParse({ ...DEFAULT_SETTINGS, announcement: 'x'.repeat(161) });
    expect(r.success).toBe(false);
  });
});

describe('categoryDeleteQuerySchema', () => {
  it('makes moveTo optional', () => {
    expect(categoryDeleteQuerySchema.parse({})).toEqual({});
    expect(categoryDeleteQuerySchema.parse({ moveTo: 'cat_x' }).moveTo).toBe('cat_x');
  });
});

describe('hero settings', () => {
  it('fills the starter slides when none were saved yet', () => {
    const parsed = settingsSchema.parse({ ...DEFAULT_SETTINGS, heroSlides: undefined, alertEmails: [] });
    expect(parsed.heroSlides.length).toBe(DEFAULT_SETTINGS.heroSlides.length);
    expect(parsed.heroTitle).toContain('\n');
  });

  it('rejects plain-http image URLs and too many slides', () => {
    const one = { ...DEFAULT_SETTINGS.heroSlides[0], image: 'http://example.com/a.jpg' };
    expect(settingsSchema.safeParse({ ...DEFAULT_SETTINGS, heroSlides: [one] }).success).toBe(false);
    const many = Array.from({ length: 13 }, (_, i) => ({ ...DEFAULT_SETTINGS.heroSlides[0], id: `s${i}` }));
    expect(settingsSchema.safeParse({ ...DEFAULT_SETTINGS, heroSlides: many }).success).toBe(false);
  });

  it('builds responsive sources for Unsplash and a single source elsewhere', () => {
    expect(heroSources('https://images.unsplash.com/photo-1?x=1').srcSet).toContain('2000w');
    expect(heroSources('/api/img/hero/a.webp')).toEqual({ src: '/api/img/hero/a.webp' });
  });
});
