import { use, useEffect, useRef, useState } from 'react';

import { cx } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { useFormatter, useTranslations } from 'use-intl';

import { readViewerMessage } from '@/modules/sliced/close-calls-gif';
import { ExportGifButton } from '@/modules/sliced/export-gif-button';
import { CardBottom, CardTop, Foot, Glitch, SlicedCard, SlicedProgress, Spacer } from '@/modules/sliced/sliced-card';
import { coverUrl, minuteSeconds, useSlicedFormat } from '@/modules/sliced/sliced-format';
import type { SlicedMap, SlicedPlayer } from '@/modules/sliced/sliced-schema';
import { Label, Line, Lines, Small } from '@/modules/sliced/sliced-text';
import type { Tone } from '@/modules/sliced/sliced-tone';
import { getReplayLoopArcviewerUrl, type ReplayLoopKind } from '@/shared/arcviewer-url';

type Moment = { scoreId: number; map: SlicedMap; songTimeSeconds: number; ppLost: number };

const MISS_CUTOFF_MS = 150;

const sceneChip = 'absolute top-1.6 bg-sliced-fg px-1.6 font-pixel text-sliced-chip text-sliced-bg uppercase';

const buttonRow = cx(
   'flex items-center gap-1.6 *:last:flex-auto',
   '[&>button]:relative [&>button]:z-5 [&>button]:cursor-pointer [&>button]:px-1 [&>button]:py-1.2 [&>button]:text-center',
   '[&>button]:border-(length:--sliced-frame) [&>button]:border-sliced-fg [&>button]:shadow-sliced-button [&>button]:shadow-tone',
   '[&>button]:font-pixel [&>button]:font-medium [&>button]:text-sliced-control [&>button]:whitespace-nowrap [&>button]:text-sliced-fg [&>button]:uppercase',
   '[&>button]:disabled:cursor-default [&>button]:disabled:opacity-35'
);

function MomentCard<T extends Moment>({
   story,
   tone,
   seed,
   kind,
   heading,
   count,
   caption,
   moments,
   loopTitle,
   rows,
   costLabel,
   gifName
}: {
   story: SlicedPlayer;
   tone: Tone;
   seed: number;
   kind: ReplayLoopKind;
   heading: string;
   count: number;
   caption?: string;
   moments: T[];
   loopTitle: (moment: T) => string;
   rows: (moment: T, index: number) => { label: string; value: string }[];
   costLabel: string;
   gifName: string;
}) {
   const t = useTranslations('sliced');
   const f = useSlicedFormat();
   const interactive = use(SlicedProgress) !== null;
   const iframeRef = useRef<HTMLIFrameElement>(null);
   const [selected, setSelected] = useState(0);
   const [readyFor, setReadyFor] = useState<number | null>(null);
   const moment = moments[selected];
   const ready = readyFor === selected;

   useEffect(() => {
      const onMessage = (event: MessageEvent) => {
         const iframe = iframeRef.current;
         if (iframe && readViewerMessage(event, iframe)?.type === 'chroviewer:ready') setReadyFor(selected);
      };
      window.addEventListener('message', onMessage);
      return () => window.removeEventListener('message', onMessage);
   }, [selected]);

   return (
      <SlicedCard tone={tone} slab={51} seed={seed}>
         <CardTop>
            <Label>{heading}</Label>
            <div className="mt-2 flex min-w-0 items-baseline gap-3">
               <Glitch text={f.int(count)} size={24} inRow />
            </div>
            {caption && <Small>{caption}</Small>}
         </CardTop>
         <CardBottom compact>
            <Spacer />
            <div className="border-sliced-fg bg-sliced-scene relative mb-3 aspect-video flex-none overflow-hidden border-(length:--sliced-frame)">
               <img
                  className={cx(
                     'absolute inset-0 size-full object-cover',
                     !ready && 'not-in-data-capturing:scale-110 not-in-data-capturing:blur-md not-in-data-capturing:brightness-50'
                  )}
                  src={coverUrl(moment.map.hash)}
                  alt=""
                  crossOrigin="anonymous"
               />
               {!ready && <Loader2 className="text-sliced-fg absolute inset-0 m-auto size-8 motion-safe:animate-spin" data-export-hidden />}
               <span className={cx(sceneChip, 'left-1.6 max-w-[62%] truncate')}>{moment.map.songName}</span>
               <span className={cx(sceneChip, 'right-1.6')}>{minuteSeconds(moment.songTimeSeconds)}</span>
               <iframe
                  key={selected}
                  ref={iframeRef}
                  className={cx('absolute inset-0 size-full', !ready && 'opacity-0')}
                  src={getReplayLoopArcviewerUrl({ kind, scoreId: moment.scoreId, time: moment.songTimeSeconds, embed: true })}
                  title={loopTitle(moment)}
                  data-export-hidden
               />
            </div>
            <Lines spacing="compact">
               {rows(moment, selected).map((row) => (
                  <Line key={row.label} label={row.label}>
                     {row.value}
                  </Line>
               ))}
               <div>
                  <Label>{costLabel}</Label>
                  <Glitch text={t('pp', { pp: f.pp(moment.ppLost) })} size={12} className="text-tone-light mt-1" />
               </div>
            </Lines>
            <Spacer />
            <div className="h-9.4 pt-1.6">
               {interactive && (
                  <div className={buttonRow} data-export-hidden>
                     <button
                        type="button"
                        className="w-7 flex-none"
                        aria-label={t('previous')}
                        disabled={selected === 0}
                        onClick={() => setSelected(selected - 1)}
                     >
                        ‹
                     </button>
                     <span className="font-pixel text-sliced-caption flex-auto text-center whitespace-nowrap">
                        {selected + 1} / {moments.length}
                     </span>
                     <button
                        type="button"
                        className="w-7 flex-none"
                        aria-label={t('next')}
                        disabled={selected === moments.length - 1}
                        onClick={() => setSelected(selected + 1)}
                     >
                        ›
                     </button>
                     <ExportGifButton key={selected} iframeRef={iframeRef} ready={ready} fileName={gifName} />
                  </div>
               )}
            </div>
            <Foot year={story.year} />
         </CardBottom>
      </SlicedCard>
   );
}

type SectionProps<T> = { story: SlicedPlayer; slug: string; section: T };

export function CloseCallsCard({ story, slug, section }: SectionProps<NonNullable<SlicedPlayer['closeCalls']>>) {
   const t = useTranslations('sliced');
   const format = useFormatter();
   const f = useSlicedFormat();

   return (
      <MomentCard
         story={story}
         tone="scoresaber"
         seed={6}
         kind="closeCall"
         heading={t('closeCalls.label')}
         count={section.good}
         caption={t('closeCalls.within', { margin: format.number(section.marginDegrees, { maximumFractionDigits: 1 }) })}
         moments={section.closest}
         loopTitle={(moment) => t('closeCalls.loopTitle', { song: moment.map.songName })}
         rows={(moment, index) => [
            {
               label: index === 0 ? t('closeCalls.closestCut') : t('closeCalls.nthCut', { n: index + 1 }),
               value: f.angle(moment.deviationDegrees, moment.limitDegrees)
            }
         ]}
         costLabel={t('closeCalls.wouldHaveCost')}
         gifName={`sliced-${story.year}-${slug}-close-calls.gif`}
      />
   );
}

export function NearMissesCard({ story, slug, section }: SectionProps<NonNullable<SlicedPlayer['nearMisses']>>) {
   const t = useTranslations('sliced');
   const f = useSlicedFormat();

   return (
      <MomentCard
         story={story}
         tone="expert"
         seed={22}
         kind="nearMiss"
         heading={t('nearMisses.label')}
         count={section.count}
         moments={section.latest}
         loopTitle={(moment) => t('nearMisses.loopTitle', { song: moment.map.songName })}
         rows={(moment, index) => [
            {
               label: index === 0 ? t('nearMisses.closestToMiss') : t('nearMisses.nthMiss', { n: index + 1 }),
               value: t('nearMisses.msOfCutoff', { ms: f.int(moment.secondsLate * 1000), cutoff: MISS_CUTOFF_MS })
            },
            { label: t('nearMisses.cutScore'), value: t('nearMisses.cutScoreOf', { score: moment.cutScore }) }
         ]}
         costLabel={t('nearMisses.wouldHaveCost')}
         gifName={`sliced-${story.year}-${slug}-near-misses.gif`}
      />
   );
}
