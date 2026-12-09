import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react';

import { Link } from '@tanstack/react-router';
import { Result } from 'better-result';
import { Check, Copy } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';

import { PlayerFollowButton } from '@/modules/player/operations/member/player-follow-button';
import { captureCardPng } from '@/modules/sliced/sliced-capture';
import { SlicedProgress } from '@/modules/sliced/sliced-card';
import { slicedCards } from '@/modules/sliced/sliced-cards';
import type { SlicedPlayer } from '@/modules/sliced/sliced-schema';
import { DIFFICULTY_TONES, toneClass, type Tone } from '@/modules/sliced/sliced-tone';
import { CopyButton } from '@/shared/components/copy-button';
import { cn } from '@/shared/format/helpers';
import { getDifficultyLabel } from '@/shared/format/strings';

const EXPORT_WIDTH = 1080;
const EXPORT_HEIGHT = 1920;
const SWIPE_PX = 40;

type SlicedStoryProps = {
   story: SlicedPlayer;
   slug: string;
   years: number[];
   card: number;
   onCardChange: (card: number) => void;
};

export function SlicedStory({ story, slug, years, card, onCardChange }: SlicedStoryProps) {
   const t = useTranslations('sliced');
   const [endTone, setEndTone] = useState<Tone>('scoresaber');
   const frameRef = useRef<HTMLDivElement>(null);
   const swipe = useRef({ x: 0, swiped: false });

   const swatches: { tone: Tone; label: string }[] = [
      { tone: 'scoresaber', label: t('scoreSaber') },
      ...DIFFICULTY_TONES.map((entry) => ({ tone: entry.tone, label: getDifficultyLabel(entry.difficulty) }))
   ];
   const cards = slicedCards(story, { slug, endTone });
   const index = Math.min(card, cards.length) - 1;
   const current = cards[index];
   const go = (delta: number) => {
      const next = index + delta;
      if (next >= 0 && next < cards.length) onCardChange(next + 1);
   };

   useEffect(() => {
      const onKeyDown = (event: KeyboardEvent) => {
         if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
         if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
         const next = index + (event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0);
         if (next !== index && next >= 0 && next < cards.length) onCardChange(next + 1);
      };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
   }, [index, cards.length, onCardChange]);

   const onPointerDown = (event: PointerEvent) => {
      swipe.current = { x: event.clientX, swiped: false };
   };
   const onPointerUp = (event: PointerEvent) => {
      const dx = event.clientX - swipe.current.x;
      if (Math.abs(dx) < SWIPE_PX) return;
      swipe.current.swiped = true;
      go(dx < 0 ? 1 : -1);
   };
   const onTap = (event: MouseEvent<HTMLDivElement>) => {
      if (swipe.current.swiped) return;
      if (event.target instanceof Element && event.target.closest('button, a, [role="button"]')) return;
      const rect = event.currentTarget.getBoundingClientRect();
      go(event.clientX - rect.left < rect.width / 3 ? -1 : 1);
   };

   const copyImage = () =>
      Result.tryPromise(async () => {
         const node = frameRef.current?.querySelector<HTMLElement>('[data-sliced-card]');
         if (!node || !window.ClipboardItem || !navigator.clipboard?.write) throw new Error('clipboard unsupported');
         const png = captureCardPng(node, EXPORT_WIDTH, EXPORT_HEIGHT).then((result) => result.unwrap());
         await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': png })]);
      });

   return (
      <div className="flex flex-1 flex-col items-center py-2 sm:py-4">
         <div className="flex w-[min(100vw,calc((100dvh-var(--content-offset-top)-var(--content-offset-bottom)-4.5rem)*9/16))] flex-col gap-2 lg:w-[calc((100dvh-5rem)*9/16)]">
            <div className="flex items-center gap-1 px-2 sm:px-0">
               {years.length > 1 && (
                  <nav aria-label={t('story.years')} className="flex min-w-0 flex-wrap gap-1">
                     {years.map((year) => (
                        <Button
                           key={year}
                           size="xs"
                           variant={year === story.year ? 'secondary' : 'ghost'}
                           nativeButton={false}
                           render={
                              <Link
                                 to="/sliced/$playerId/{-$year}"
                                 params={{ playerId: slug, year }}
                                 aria-current={year === story.year ? 'page' : undefined}
                              />
                           }
                        >
                           {year}
                        </Button>
                     ))}
                  </nav>
               )}
               <CopyButton copyAction={copyImage} errorMessage={t('story.copyFailed')}>
                  {({ buttonProps, copied }) => (
                     <Button size="xs" variant="secondary" className="ml-auto" {...buttonProps}>
                        {copied ? <Check /> : <Copy />}
                        {copied ? t('story.copied') : t('story.copy')}
                     </Button>
                  )}
               </CopyButton>
            </div>

            <div
               ref={frameRef}
               className="relative z-46 cursor-pointer touch-pan-y select-none"
               onPointerDown={onPointerDown}
               onPointerUp={onPointerUp}
               onClick={onTap}
            >
               <SlicedProgress value={{ index, total: cards.length, onSelect: (next) => onCardChange(next + 1) }}>
                  <div
                     key={`${story.year}-${current.id}`}
                     className="motion-safe:animate-in motion-safe:fade-in-40 motion-safe:slide-in-from-right-sliced-step duration-180 ease-out"
                  >
                     {current.node}
                  </div>
               </SlicedProgress>
            </div>

            {current.id === 'end' && (
               <div className="flex items-center justify-center gap-2 py-1" role="radiogroup" aria-label={t('story.colour')}>
                  {swatches.map(({ tone, label }) => (
                     <button
                        key={tone}
                        type="button"
                        role="radio"
                        aria-checked={endTone === tone}
                        aria-label={label}
                        onClick={() => setEndTone(tone)}
                        className={cn(
                           'size-6 cursor-pointer rounded-full border-2 border-transparent bg-tone',
                           toneClass[tone],
                           endTone === tone && 'border-foreground'
                        )}
                     />
                  ))}
               </div>
            )}

            {current.id === 'twin' && story.twin && (
               <div className="flex items-center justify-center gap-2 py-1">
                  <PlayerFollowButton playerId={story.twin.player.id} />
               </div>
            )}
         </div>
      </div>
   );
}
