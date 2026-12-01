# Design system (approved 2026-11-23)

Reference canvas: "Preppal — Storefront & Admin Design" (claude.ai artifact). Inspired by HelloFresh (hero,
feature rows with labels on photos), Licious (round category tiles, product cards), Gousto (offer box → cutoff
countdown). Real photography only — no illustrations.

## Tokens (`apps/*/src/styles.css` → Tailwind classes)
| Token | Hex | Use |
|---|---|---|
| `forest` | #1F4D3A | primary: header CTA, buttons, hero bg, prices |
| `forest-deep` | #163A2C | promo bar, footer, deals band, admin sidebar |
| `sage` | #C8DB8A | highlights on dark, focus ring |
| `sage-soft` | #EAF0E2 | selected states, icon chips |
| `cream` | #FAF7F1 | page background |
| `cream-btn` | #F6F1E4 | primary button on dark backgrounds |
| `sand` | #F1ECE1 | "How it works" band, image placeholders |
| `ink` | #1B2A22 | body text |
| `muted` | #5C6A61 | secondary text (passes 4.5:1 on white) |
| `line` | #ECE6DA | borders |
| `terra` | #C4572A | deals / Eid / limited badges, errors |
| `gold` | #8A6A2E | small uppercase kickers |

## Type
- Display: **Plus Jakarta Sans (headings)** 600/700 (`font-display`, all h1–h3). Tight tracking on big headings.
- Body/UI: **Plus Jakarta Sans** 400–700 (`font-sans`).
- Loaded from Google Fonts in each `index.html`.

## Components
- Product card: photo 216 px (hover zoom), badge pill top-left, Plus Jakarta Sans (headings) name, one-line description, price +
  "Add" outline pill (fills green on hover), delivery line with truck icon.
- Category tile: 132–148 px circular photo + name + one-line sub.
- Hero: copy left on forest; right half full-bleed slideshow — 8 Unsplash photos (`HERO_SLIDES` in lib/site.ts,
  loaded from images.unsplash.com with srcset), 3.5 s per photo, 0.8 s crossfade, a different camera move per photo,
  story-style progress bars, 01/08 counter, prev/next, swipe; only prev/current/next mounted. Live cutoff countdown.
- Feature row: 400 px rounded photo with two white label pills + kicker/heading/body.
- Motion: hero copy cascades in (`.hero-stagger`); sections, cards, tiles and steps fade/slide in on scroll via
  `<Reveal delay from>` (`components/Reveal.tsx`, CSS `.reveal` in styles.css); card hover lift + image zoom + "View
  details" chip; Add button pops to "✓ Added", cart count bumps, bottom toast "X added · View cart"; feature chips
  float; WhatsApp button pulses. Header hides on scroll down and returns on scroll up (stays while focused).
  Everything is disabled under `prefers-reduced-motion`.
- Copy that depends on admin settings (cutoff, delivery time, city, min order, pause) comes from `useStoreInfo()` —
  never hard-code "11 PM", "5 PM" or "Sahiwal".

## Imagery
- `public/images/products/*` — cropped from Preppal's Instagram posts (replace with original photos).
- Hero photos: Unsplash CDN (free Unsplash License, no attribution needed). To self-host later, save at 2000px
  and swap the URLs in `HERO_SLIDES`.
- `public/images/site/*` — Unsplash (free licence): chopping, karahi, mortar, spread, onions, spices, grill, thali.
- Logo: `public/images/logo.png` (from Instagram profile; get the vector original).

## Admin panel (v2, 2026-11-24 — modelled on the Selling Squads app/admin console)
Light, airy "app" look: the sidebar sits on a pale canvas and every page lives in one white inset panel with a
breadcrumb bar. Headings are Plus Jakarta Sans bold (Plus Jakarta Sans (headings) only for the Preppal wordmark). Brand green is the accent.
- **Tokens** (`apps/admin/src/styles.css` only): `canvas` #F3F5F1, `surface` white, `subtle` #F7F8F5, `ink` #14201A
  (text + dark pill buttons), `muted`, `faint`, `line`, `line-strong`; soft/ink tint pairs `sage-soft`, `amber-*`,
  `sky-*`, `plum-*`, `clay-*`, `rose-*`, `terra-*`, `stone-soft`; `--radius-card` 20px; `shadow-card`, `shadow-pop`,
  `shadow-pill`. Utility classes: `.pill-active` (brand gradient for the selected tab), `.hero-wash` (soft glow).
- **Shell**: brand block, "Jump to… ⌘K" command palette, grouped nav (Daily / Catalog / Setup) with the active item
  as a white raised pill and terra icon; top bar with breadcrumbs, "Taking orders / Orders paused" pill and
  "Storefront ↗". Phones: top bar + slide-down menu.
- **Kit** (`components/ui/controls.tsx`, `ui/display.tsx`, `overlays.tsx`):
  - Buttons are pills: `primary` (ink), `brand` (forest), `secondary`, `ghost`, `danger`; `ButtonIcon` puts a "+" in a
    small circle on create buttons.
  - `Card` with tinted `IconChip` + title + description; `StatStrip` = one KPI card split into cells;
    `PageHeader`; `Badge` (dot variant for status); `Avatar` (tinted initials); `EmptyState`; `Skeleton`.
  - `Segmented` pill tabs with counts; `SearchInput` (round); `OptionCard` (choice card with check badge); `Step`
    (numbered form step); `Toggle` (ink when on); `Field`, `Input`, `PrefixInput`, `Select`, `Textarea`.
  - `Modal` (title + description, scrolling body, footer bar with summary left / actions right), `Drawer`,
    `RowMenu` ("⋯" actions, flips upward near the bottom), `SaveBar` (dark pill), toasts + confirm dialog.
- Create/edit dialogs follow the "promo code" pattern: numbered steps on the left, live storefront preview on the
  right (see `CategoryModal`).
- Shapes: search bars and dropdowns are **capsules** (`SearchInput`, `Select` with its own chevron 16px from the right,
  `Input pill`); form text fields stay rounded boxes. Each control owns its radius/padding (built on `fieldBase`) —
  don't override radius or padding through `className`.
- Order board is a table at container width ≥ 48rem (Customer · Items · Status + rider · Total + COD/Paid · next step)
  and a stacked card below that (container queries, so it adapts to the panel, not the window).
- Printing: `data-print-hide` hides chrome; `printSection('prep')` prints only the prep list.

## Admin density & toolbars (2026-12-01)
- **Filters are dropdowns, not pill tabs.** `FilterSelect` (32px capsule: "Label  Value  count ▾") wraps a transparent native
  `<select>`, so phones get the system list sheet. Tinted sage when not on its first option (`tint={false}` for pickers like
  period/day). `Segmented` is no longer used on pages.
- **One line of controls.** Page controls go in `PageHeader` actions; card controls in `Card` actions or a `Toolbar`
  (`flex-wrap md:flex-nowrap`). Search in toolbars = `SearchInput compact` (min 176px, wraps to its own line on phones).
- Sizes: page title 22/24px, stat value 19px with small icon chip, card title 15px; buttons, inputs and selects 36px;
  toolbar controls 32px; list rows py-2.5 with 32px icon/avatar; Card headers keep actions beside the title (`min-w-0` cards).
- Charts: Reports uses a single-series line + soft area (monotone curve, 2px non-scaling stroke), crosshair tooltip, best-point
  label, chart/table `IconToggle`.

