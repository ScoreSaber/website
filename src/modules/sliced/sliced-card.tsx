import { createContext, use, type CSSProperties, type ReactNode } from 'react';

import { cx } from 'class-variance-authority';
import { useTranslations } from 'use-intl';

import { Cubes } from '@/modules/sliced/sliced-art';
import { SLICED_HOST } from '@/modules/sliced/sliced-format';
import { toneClass, type Tone } from '@/modules/sliced/sliced-tone';

export const SlicedProgress = createContext<{ index: number; total: number; onSelect: (index: number) => void } | null>(null);

export const canvasClass = 'sliced-canvas clip-notched relative overflow-hidden bg-sliced-bg text-left font-sans text-sliced-fg';

export function CardShell({ className, style, children }: { className?: string; style?: CSSProperties; children: ReactNode }) {
   return (
      <div data-sliced-card className={cx(canvasClass, 'aspect-9/16 w-full', className)} style={style}>
         {children}
      </div>
   );
}

export type SlabStyle = CSSProperties & { '--slab': string };

export function SlicedCard({ tone, slab, seed, children }: { tone: Tone; slab: number; seed: number; children: ReactNode }) {
   const style: SlabStyle = { '--slab': `${slab}cqw` };
   return (
      <CardShell className={toneClass[tone]} style={style}>
         <Slab />
         <Cubes seed={seed} slab={slab} />
         <Progress />
         <CardContent>{children}</CardContent>
      </CardShell>
   );
}

export function CardContent({ children }: { children: ReactNode }) {
   return <div className="text-sliced-body leading-sliced-body absolute inset-0 z-2 flex flex-col px-7 pt-8 pb-4.5 font-medium">{children}</div>;
}

export function Slab({ landscape = false }: { landscape?: boolean }) {
   return <div className={cx('absolute inset-0 bg-tone', landscape ? 'clip-stairs-landscape' : 'clip-stairs')} />;
}

export function Progress({ plain = false }: { plain?: boolean }) {
   const t = useTranslations('sliced');
   const progress = use(SlicedProgress);
   if (!progress) return null;

   return (
      <div className="inset-x-6.6 top-1.4 absolute z-3 flex">
         {Array.from({ length: progress.total }, (_, n) => (
            <button
               key={n}
               type="button"
               aria-label={t('story.position', { current: n + 1, total: progress.total })}
               aria-current={n === progress.index ? 'step' : undefined}
               onClick={() => progress.onSelect(n)}
               className={cx(
                  'flex h-4.3 flex-1 cursor-pointer items-center px-0.4 focus-visible:outline-(length:--sliced-rule)',
                  plain ? 'focus-visible:outline-white' : 'focus-visible:outline-tone-ink'
               )}
            >
               <span
                  className={cx(
                     'h-1.1 flex-1',
                     plain ? (n <= progress.index ? 'bg-white' : 'bg-sliced-track') : n <= progress.index ? 'bg-tone-ink' : 'bg-tone-track'
                  )}
               />
            </button>
         ))}
      </div>
   );
}

export function CardTop({ children }: { children: ReactNode }) {
   return (
      <div data-on-tone className="text-tone-ink flex h-[calc(var(--slab)-8cqw)] min-w-0 flex-none flex-col">
         {children}
      </div>
   );
}

export function CardBottom({ compact = false, children }: { compact?: boolean; children: ReactNode }) {
   return <div className={cx('flex min-h-0 flex-1 flex-col', compact ? 'pt-8' : 'pt-11')}>{children}</div>;
}

export function Spacer() {
   return <div className="flex-1" />;
}

type FootProps = { year: number } | { slug: string; landscape?: boolean };

export function Foot(props: FootProps) {
   const t = useTranslations('sliced');
   const landscape = 'landscape' in props && props.landscape;

   return (
      <div
         className={cx(
            'flex items-center justify-between font-pixel font-medium text-sliced-muted uppercase',
            landscape ? 'mt-1.6 text-sliced-link-foot tracking-sliced-link-foot' : 'mt-3.5 text-sliced-fine tracking-sliced-foot'
         )}
      >
         <span className={cx('flex items-center', landscape ? 'gap-1 whitespace-nowrap' : 'gap-1.5')}>
            <img src="/scoresaber.svg" alt="" className={cx('w-auto', landscape ? 'h-2.2' : 'h-4.6')} />
            {'year' in props ? (
               t('foot', { year: props.year })
            ) : (
               <>
                  {SLICED_HOST}/{props.slug}
               </>
            )}
         </span>
         {'year' in props && <span className="flex items-center gap-1.5">{SLICED_HOST}</span>}
      </div>
   );
}

const PIXEL_GLYPH_EM = 0.62;

type GlitchProps = { text: string; size: number; width?: number; inRow?: boolean; className?: string };

export function Glitch({ text, size, width = 86, inRow = false, className }: GlitchProps) {
   const style: CSSProperties & { '--glitch-size': string } = { '--glitch-size': `${Math.min(size, width / (text.length * PIXEL_GLYPH_EM))}cqw` };
   return (
      <div
         data-text={text}
         className={cx(
            'glitch inline-block font-pixel text-(length:--glitch-size) leading-none whitespace-nowrap uppercase',
            inRow ? 'min-w-0' : 'self-start',
            className
         )}
         style={style}
      >
         {text}
      </div>
   );
}
