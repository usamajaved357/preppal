import type { HeroFocus, HeroSlide } from '@preppal/shared';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { IconAlert, IconCheck, IconImage, IconRefresh } from '../../components/icons';
import { Modal } from '../../components/overlays';
import { Button, ErrorNote, Field, FilterSelect, Input, Step } from '../../components/ui';
import { send } from '../../lib/api';
import { toWebp } from '../../lib/image';
import { checkPhoto, FOCUS_OPTIONS, HERO_PHOTO, PHOTO_TIPS, type SizeCheck, slideSrc } from './hero';
import { SlidePreview } from './SlidePreview';

interface Picked {
  file: File;
  url: string;
  check: SizeCheck;
}

/** Add or edit one homepage slide: photo guide → pick photo → see crops → words. Uploads only on save. */
export function SlideModal({
  initial,
  onSave,
  onClose,
}: {
  initial?: HeroSlide;
  onSave: (s: HeroSlide) => void;
  onClose: () => void;
}) {
  const [picked, setPicked] = useState<Picked | null>(null);
  const [pickError, setPickError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [tag, setTag] = useState(initial?.tag ?? '');
  const [caption, setCaption] = useState(initial?.caption ?? '');
  const [alt, setAlt] = useState(initial?.alt ?? '');
  const [focus, setFocus] = useState<HeroFocus>(initial?.focus ?? 'center');

  useEffect(() => () => (picked ? URL.revokeObjectURL(picked.url) : undefined), [picked]);

  const pick = async (file: File | undefined) => {
    setPickError('');
    if (!file) return;
    if (!file.type.startsWith('image/'))
      return setPickError('That file is not an image. Use JPG, PNG or WebP.');
    if (file.size > HERO_PHOTO.maxMb * 1024 * 1024)
      return setPickError(`That photo is over ${HERO_PHOTO.maxMb} MB. Export a smaller copy and try again.`);
    try {
      const bmp = await createImageBitmap(file);
      setPicked({ file, url: URL.createObjectURL(file), check: checkPhoto(bmp.width, bmp.height) });
      bmp.close();
    } catch {
      setPickError('Could not read that image. Try saving it as JPG first.');
    }
  };

  const save = useMutation({
    mutationFn: async () => {
      let image = initial?.image ?? '';
      if (picked) {
        const fd = new FormData();
        fd.append('folder', 'hero');
        fd.append(
          'file',
          new File([await toWebp(picked.file, 2000, 0.85)], 'hero.webp', { type: 'image/webp' }),
        );
        image = (await send<{ key: string }>('POST', '/admin/uploads', fd)).key;
      }
      return image;
    },
    onSuccess: (image) =>
      onSave({
        id: initial?.id ?? `s${Date.now().toString(36)}`,
        image,
        tag: tag.trim(),
        caption: caption.trim(),
        alt: alt.trim() || caption.trim(),
        focus,
        isActive: initial?.isActive ?? true,
      }),
  });

  const src = picked?.url ?? (initial ? slideSrc(initial.image) : '');
  const blocked = picked?.check.level === 'bad';
  const canSave = !!src && !blocked && !save.isPending;

  return (
    <Modal
      title={initial ? 'Edit slide' : 'Add a homepage slide'}
      description="Slides rotate in the big photo area at the top of the storefront homepage."
      onClose={onClose}
      width="max-w-4xl"
      footer={
        <>
          <span className="text-[13px] text-muted">
            {save.isPending ? 'Compressing and uploading…' : 'Changes go live when you save the page.'}
          </span>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={() => save.mutate()} disabled={!canSave}>
              {save.isPending ? 'Uploading…' : initial ? 'Update slide' : 'Add slide'}
            </Button>
          </div>
        </>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <Step n={1} title="Photo" />
          {src ? (
            <>
              <div className="grid grid-cols-[minmax(0,1fr)_120px] items-end gap-3 sm:grid-cols-[minmax(0,1fr)_150px]">
                <SlidePreview src={src} focus={focus} tag={tag} caption={caption} variant="desktop" />
                <SlidePreview src={src} focus={focus} tag={tag} caption={caption} variant="phone" />
              </div>
              {picked && <SizeNote check={picked.check} />}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <FilterSelect
                  label="Keep in view"
                  tint={false}
                  value={focus}
                  onChange={setFocus}
                  options={FOCUS_OPTIONS}
                />
                <label className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-full border border-line-strong px-3 text-[13px] font-semibold text-ink transition hover:border-faint">
                  <IconRefresh width={15} height={15} /> Replace photo
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(e) => {
                      void pick(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </>
          ) : (
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                void pick(e.dataTransfer.files[0]);
              }}
              className={`flex aspect-[16/9] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-6 text-center transition ${
                dragging
                  ? 'border-forest bg-sage-soft'
                  : 'border-line-strong hover:border-forest hover:bg-canvas'
              }`}
            >
              <span className="grid h-12 w-12 place-items-center rounded-full bg-sage-soft text-forest">
                <IconImage width={24} height={24} />
              </span>
              <span className="text-[15px] font-bold text-ink">Choose a photo or drop it here</span>
              <span className="text-[13px] text-muted">
                Best: {HERO_PHOTO.width} × {HERO_PHOTO.height} px landscape · JPG, PNG or WebP
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => {
                  void pick(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>
          )}
          {pickError && <p className="text-[13px] font-medium text-terra">{pickError}</p>}
          <PhotoGuide compact={!!src} />
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <Step n={2} title="Words on the slide" />
          <Field label="Label" hint={`${tag.length}/30 · small tag above the caption, e.g. “Karahi night”`}>
            <Input value={tag} maxLength={30} onChange={(e) => setTag(e.target.value)} />
          </Field>
          <Field label="Caption" hint={`${caption.length}/80 · one short line`}>
            <Input
              value={caption}
              maxLength={80}
              placeholder="Your karahi, minus the prep work"
              onChange={(e) => setCaption(e.target.value)}
            />
          </Field>
          <Field
            label="Photo description"
            hint="What's in the photo — read aloud to blind visitors and used by Google. Defaults to the caption."
          >
            <Input
              value={alt}
              maxLength={140}
              placeholder="Chicken karahi with fresh coriander"
              onChange={(e) => setAlt(e.target.value)}
            />
          </Field>
          <ErrorNote error={save.error} />
        </div>
      </div>
    </Modal>
  );
}

function SizeNote({ check }: { check: SizeCheck }) {
  const tone =
    check.level === 'good'
      ? 'bg-sage-soft text-forest'
      : check.level === 'warn'
        ? 'bg-amber-soft text-amber-ink'
        : 'bg-rose-soft text-rose-ink';
  return (
    <p className={`flex items-start gap-2 rounded-xl px-3 py-2 text-[13px] font-medium ${tone}`}>
      {check.level === 'good' ? (
        <IconCheck width={16} height={16} className="mt-px shrink-0" />
      ) : (
        <IconAlert width={16} height={16} className="mt-px shrink-0" />
      )}
      {check.message}
    </p>
  );
}

/** The photo checklist. Full grid before a photo is chosen, one line after. */
export function PhotoGuide({ compact = false }: { compact?: boolean }) {
  if (compact)
    return (
      <p className="text-xs text-faint">
        Tip: {HERO_PHOTO.width} × {HERO_PHOTO.height} px landscape, dish in the middle, no text on the photo.
      </p>
    );
  return (
    <div className="rounded-2xl border border-line bg-canvas p-4">
      <div className="mb-3 text-xs font-bold tracking-[0.1em] text-faint uppercase">Photo guide</div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {PHOTO_TIPS.map((t) => (
          <li key={t.title} className="flex gap-2.5">
            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-forest text-white">
              <IconCheck width={11} height={11} strokeWidth={3} />
            </span>
            <span className="min-w-0">
              <span className="block text-[13px] font-bold text-ink">{t.title}</span>
              <span className="block text-xs text-muted">{t.body}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
