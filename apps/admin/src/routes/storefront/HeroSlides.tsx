import { type HeroSlide, MAX_HERO_SLIDES } from '@preppal/shared';
import { useState } from 'react';
import { IconAlert, IconChevronDown, IconEdit, IconImage, IconPlus, IconTrash } from '../../components/icons';
import { useFeedback } from '../../components/overlays';
import { Badge, Button, ButtonIcon, Card, IconButton, Toggle } from '../../components/ui';
import { FOCUS_OPTIONS, HERO_PHOTO, slideSrc } from './hero';
import { PhotoGuide, SlideModal } from './SlideModal';

/** List of homepage slides: reorder, show/hide, edit, remove, add. Edits stay local until the page is saved. */
export function HeroSlidesCard({
  slides,
  onChange,
  readOnly,
}: {
  slides: HeroSlide[];
  onChange: (s: HeroSlide[]) => void;
  readOnly: boolean;
}) {
  const { confirm } = useFeedback();
  const [editing, setEditing] = useState<HeroSlide | 'new' | null>(null);
  const visible = slides.filter((s) => s.isActive).length;
  const full = slides.length >= MAX_HERO_SLIDES;

  const move = (i: number, by: -1 | 1) => {
    const next = [...slides];
    const [s] = next.splice(i, 1);
    if (s) next.splice(i + by, 0, s);
    onChange(next);
  };
  const update = (id: string, patch: Partial<HeroSlide>) =>
    onChange(slides.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const remove = async (s: HeroSlide) => {
    const ok = await confirm({
      title: 'Remove this slide?',
      body: `“${s.caption || s.tag || 'Untitled slide'}” will disappear from the homepage after you save.`,
      confirmLabel: 'Remove slide',
      danger: true,
    });
    if (ok) onChange(slides.filter((x) => x.id !== s.id));
  };

  return (
    <Card
      icon={<IconImage width={18} height={18} />}
      tone="amber"
      title="Homepage slides"
      description={`The rotating photos at the top of the homepage. ${visible} of ${slides.length} showing · up to ${MAX_HERO_SLIDES}.`}
      actions={
        !readOnly && (
          <Button onClick={() => setEditing('new')} disabled={full}>
            <ButtonIcon>
              <IconPlus width={14} height={14} />
            </ButtonIcon>
            Add slide
          </Button>
        )
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 rounded-2xl bg-forest px-4 py-3 text-[13px] text-white">
          <strong className="text-sage">Photo size</strong>
          <span>
            {HERO_PHOTO.width} × {HERO_PHOTO.height} px, landscape (3:2)
          </span>
          <span className="text-white/70">Min {HERO_PHOTO.minWidth} px wide</span>
          <span className="text-white/70">Dish in the centre · no text on photo</span>
        </div>

        {visible === 0 && (
          <p className="flex items-start gap-2 rounded-xl bg-amber-soft px-3 py-2 text-[13px] font-medium text-amber-ink">
            <IconAlert width={16} height={16} className="mt-px shrink-0" />
            No slides are showing — the homepage will show only the green panel. Add or switch on at least
            one.
          </p>
        )}

        {slides.length === 0 ? (
          <PhotoGuide />
        ) : (
          <ol className="flex flex-col gap-2.5">
            {slides.map((s, i) => (
              <li
                key={s.id}
                className={`flex flex-wrap items-center gap-3 rounded-2xl border border-line p-2.5 pr-3 transition sm:flex-nowrap ${
                  s.isActive ? 'bg-surface' : 'bg-subtle'
                }`}
              >
                <span className="grid w-6 shrink-0 place-items-center text-[13px] font-bold text-faint tabular-nums">
                  {i + 1}
                </span>
                <button
                  type="button"
                  onClick={() => !readOnly && setEditing(s)}
                  className="relative aspect-[3/2] w-32 shrink-0 overflow-hidden rounded-xl bg-sand ring-1 ring-line sm:w-36"
                  aria-label={`Edit slide ${i + 1}`}
                >
                  <img
                    src={slideSrc(s.image)}
                    alt=""
                    loading="lazy"
                    className={`h-full w-full object-cover transition ${s.isActive ? '' : 'opacity-45 grayscale'}`}
                  />
                </button>
                <div className="min-w-0 flex-1 basis-48">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {s.tag && <Badge tone="green">{s.tag}</Badge>}
                    {!s.isActive && <Badge tone="gray">Hidden</Badge>}
                    {s.focus !== 'center' && (
                      <Badge tone="sky">Focus: {FOCUS_OPTIONS.find((f) => f.value === s.focus)?.label}</Badge>
                    )}
                  </div>
                  <div className="mt-1 truncate text-[14.5px] font-bold text-ink">
                    {s.caption || <span className="font-medium text-faint">No caption</span>}
                  </div>
                  <div className="truncate text-xs text-muted">{s.alt || 'No photo description'}</div>
                </div>
                {!readOnly && (
                  <div className="ml-auto flex shrink-0 items-center gap-1">
                    <IconButton label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
                      <IconChevronDown width={16} height={16} className="rotate-180" />
                    </IconButton>
                    <IconButton
                      label="Move down"
                      disabled={i === slides.length - 1}
                      onClick={() => move(i, 1)}
                    >
                      <IconChevronDown width={16} height={16} />
                    </IconButton>
                    <span className="mx-1.5">
                      <Toggle
                        checked={s.isActive}
                        label={s.isActive ? 'Showing — click to hide' : 'Hidden — click to show'}
                        onChange={(v) => update(s.id, { isActive: v })}
                      />
                    </span>
                    <IconButton label="Edit slide" onClick={() => setEditing(s)}>
                      <IconEdit width={16} height={16} />
                    </IconButton>
                    <IconButton
                      label="Remove slide"
                      onClick={() => void remove(s)}
                      className="hover:!bg-rose-soft hover:!text-rose-ink"
                    >
                      <IconTrash width={16} height={16} />
                    </IconButton>
                  </div>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>

      {editing && (
        <SlideModal
          initial={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
          onSave={(saved) => {
            onChange(
              editing === 'new' ? [...slides, saved] : slides.map((x) => (x.id === saved.id ? saved : x)),
            );
            setEditing(null);
          }}
        />
      )}
    </Card>
  );
}
