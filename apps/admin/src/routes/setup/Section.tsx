import type { ReactNode } from 'react';
import { IconChip, type Tone } from '../../components/ui';

/** Settings-style block: icon, title and explanation on the left, controls on the right. */
export function Section({
  icon,
  tone,
  title,
  body,
  children,
  aside,
}: {
  icon: ReactNode;
  tone: Tone;
  title: string;
  body: ReactNode;
  children: ReactNode;
  /** Extra content under the explanation (e.g. a tip). */
  aside?: ReactNode;
}) {
  return (
    <section className="grid gap-5 rounded-[var(--radius-card)] border border-line bg-surface p-5 shadow-card lg:grid-cols-[260px_minmax(0,1fr)] lg:p-6">
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <IconChip tone={tone}>{icon}</IconChip>
          <div>
            <h2 className="text-[15.5px] font-bold text-ink">{title}</h2>
            <div className="mt-1 text-[13px] text-muted">{body}</div>
          </div>
        </div>
        {aside}
      </div>
      <div className="flex min-w-0 flex-col gap-4">{children}</div>
    </section>
  );
}
