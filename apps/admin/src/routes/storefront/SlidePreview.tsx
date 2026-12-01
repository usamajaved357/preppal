import type { HeroFocus } from '@preppal/shared';
import { FOCUS_CLASS } from './hero';

/**
 * Mock of how a slide sits on the storefront. Desktop: wide frame, left edge fading into the green copy
 * panel, caption bottom-left. Phone: near-square band, so the sides are cropped.
 */
export function SlidePreview({
  src,
  focus,
  tag,
  caption,
  variant,
}: {
  src: string;
  focus: HeroFocus;
  tag: string;
  caption: string;
  variant: 'desktop' | 'phone';
}) {
  const phone = variant === 'phone';
  return (
    <figure className="flex min-w-0 flex-col gap-1.5">
      <div
        className={`relative overflow-hidden bg-forest-deep ring-1 ring-line ${
          phone ? 'aspect-[375/380] w-full rounded-[18px]' : 'aspect-[16/10] w-full rounded-xl'
        }`}
      >
        <img src={src} alt="" className={`h-full w-full object-cover ${FOCUS_CLASS[focus]}`} />
        {!phone && (
          <span className="absolute inset-y-0 left-0 w-[38%] bg-gradient-to-r from-forest via-forest/50 to-transparent" />
        )}
        <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/60 to-transparent" />
        <span
          className={`absolute bottom-0 flex flex-col items-start gap-1 ${phone ? 'inset-x-2.5 pb-2.5' : 'right-3 left-[14%] pb-3'}`}
        >
          {tag && (
            <span className="rounded-full bg-sage px-1.5 py-0.5 text-[8px] font-bold tracking-wider text-forest-deep uppercase">
              {tag}
            </span>
          )}
          {caption && (
            <span
              className={`leading-tight font-bold text-white drop-shadow ${phone ? 'text-[11px]' : 'text-[13px]'}`}
            >
              {caption}
            </span>
          )}
        </span>
      </div>
      <figcaption className="text-center text-[11.5px] font-medium text-faint">
        {phone ? 'Phone' : 'Computer'}
      </figcaption>
    </figure>
  );
}
