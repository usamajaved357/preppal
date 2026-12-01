import { DEFAULT_SETTINGS, type Settings } from '@preppal/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { IconArrowUpRight, IconEdit, IconMegaphone } from '../../components/icons';
import { SaveBar, useFeedback } from '../../components/overlays';
import { buttonCls, ErrorNote, Field, Input, PageHeader, Skeleton, Textarea } from '../../components/ui';
import { get, send } from '../../lib/api';
import { useMe } from '../../lib/me';
import { formatHour, STOREFRONT_URL } from '../../lib/site';
import { Section } from '../setup/Section';
import { HeroSlidesCard } from './HeroSlides';
import { slideSrc } from './hero';

/** What customers see on the storefront: homepage slides, the headline beside them, the top announcement bar. */
export function StorefrontPage() {
  const qc = useQueryClient();
  const { toast } = useFeedback();
  const me = useMe();
  const readOnly = me.data?.role !== 'owner';
  const s = useQuery({ queryKey: ['settings'], queryFn: () => get<Settings>('/admin/settings') });
  const [form, setForm] = useState<Settings | null>(null);
  useEffect(() => {
    if (s.data) setForm(s.data);
  }, [s.data]);

  const save = useMutation({
    mutationFn: (body: Settings) => send('PUT', '/admin/settings', body),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['settings'] });
      toast('Saved — the storefront shows it right away');
    },
  });

  if (!form || !s.data)
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-80" />
      </div>
    );

  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setForm({ ...form, [k]: v });
  const dirty = JSON.stringify(form) !== JSON.stringify(s.data);
  const defaultBar = `Order by ${formatHour(form.cutoffHour)} for delivery tomorrow by ${form.deliveryByLabel} · Cash on delivery`;
  const cover = form.heroSlides.find((x) => x.isActive);

  return (
    <>
      <PageHeader
        title="Storefront"
        subtitle="What customers see on the website: homepage photos, the headline and the announcement bar."
        actions={
          STOREFRONT_URL && (
            <a href={STOREFRONT_URL} target="_blank" rel="noreferrer" className={buttonCls('secondary')}>
              View site <IconArrowUpRight width={15} height={15} />
            </a>
          )
        }
      />
      {readOnly && (
        <p className="mb-5 rounded-2xl border border-line bg-subtle px-4 py-3 text-sm text-muted">
          You can view these settings. Only the owner can change them.
        </p>
      )}
      <ErrorNote error={save.error} />

      <div className="flex max-w-5xl flex-col gap-5">
        <HeroSlidesCard slides={form.heroSlides} onChange={(v) => set('heroSlides', v)} readOnly={readOnly} />

        <fieldset disabled={readOnly} className="flex flex-col gap-5">
          <Section
            icon={<IconEdit width={18} height={18} />}
            tone="green"
            title="Homepage headline"
            body="The big text on the green panel next to the slides."
          >
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
              <Field label="Small line above" hint={`${form.heroKicker.length}/40`}>
                <Input
                  value={form.heroKicker}
                  maxLength={40}
                  onChange={(e) => set('heroKicker', e.target.value)}
                />
              </Field>
              <Field label="Headline" hint={`${form.heroTitle.length}/60 · press Enter for a second line`}>
                <Textarea
                  rows={2}
                  maxLength={60}
                  className="!min-h-0"
                  value={form.heroTitle}
                  onChange={(e) => set('heroTitle', e.target.value)}
                />
              </Field>
            </div>
            <Field label="Intro" hint={`${form.heroText.length}/220`}>
              <Textarea
                rows={3}
                maxLength={220}
                value={form.heroText}
                onChange={(e) => set('heroText', e.target.value)}
              />
            </Field>
            <div>
              <div className="mb-1.5 text-xs font-bold tracking-[0.1em] text-faint uppercase">Preview</div>
              <div className="grid overflow-hidden rounded-2xl border border-line bg-forest sm:grid-cols-[1fr_0.9fr]">
                <div className="flex flex-col gap-2 p-5 text-white">
                  <span className="text-[10.5px] font-semibold tracking-[1.4px] text-sage uppercase">
                    {form.heroKicker}
                  </span>
                  <span className="text-[26px] leading-[1.05] font-bold tracking-tight whitespace-pre-line">
                    {form.heroTitle || 'Headline'}
                  </span>
                  <span className="text-[12.5px] leading-relaxed text-white/75">{form.heroText}</span>
                </div>
                {cover && (
                  <div className="relative hidden sm:block">
                    <img
                      src={slideSrc(cover.image)}
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                    <span className="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-forest to-transparent" />
                  </div>
                )}
              </div>
            </div>
          </Section>

          <Section
            icon={<IconMegaphone width={18} height={18} />}
            tone="plum"
            title="Announcement bar"
            body="The thin line at the very top of every storefront page. Leave empty to show the cutoff reminder."
          >
            <Field
              label="Message"
              hint={`${form.announcement.length}/160 · e.g. a deal, a holiday note or a new product`}
            >
              <Input
                value={form.announcement}
                maxLength={160}
                placeholder={defaultBar}
                onChange={(e) => set('announcement', e.target.value)}
              />
            </Field>
            <div>
              <div className="mb-1.5 text-xs font-bold tracking-[0.1em] text-faint uppercase">Preview</div>
              <div className="overflow-hidden rounded-2xl border border-line">
                <div className="bg-forest-deep px-4 py-2 text-center text-[13px] text-[#E4EBDD]">
                  {form.ordersPaused ? (
                    <strong className="font-semibold text-sage">
                      {form.pauseMessage || DEFAULT_SETTINGS.pauseMessage}
                    </strong>
                  ) : (
                    form.announcement || defaultBar
                  )}
                </div>
                <div className="h-8 bg-cream" />
              </div>
              {form.ordersPaused && (
                <p className="mt-2 text-xs text-muted">
                  Orders are paused, so the bar shows your pause message instead (Settings → Taking orders).
                </p>
              )}
            </div>
          </Section>
        </fieldset>
      </div>

      <SaveBar
        show={dirty && !readOnly}
        saving={save.isPending}
        onSave={() => save.mutate(form)}
        onDiscard={() => setForm(s.data)}
      />
    </>
  );
}
