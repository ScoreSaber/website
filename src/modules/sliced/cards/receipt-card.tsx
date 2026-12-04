import { Result } from 'better-result';
import { cva } from 'class-variance-authority';
import JsBarcode from 'jsbarcode';
import { useTranslations } from 'use-intl';
import { z } from 'zod';

import { CardShell, Progress } from '@/modules/sliced/sliced-card';
import { DAY_MS, SLICED_HOST, useSlicedFormat } from '@/modules/sliced/sliced-format';
import { MapLink } from '@/modules/sliced/sliced-links';
import type { SlicedPlayer } from '@/modules/sliced/sliced-schema';

const row = cva('grid gap-1.5 whitespace-nowrap [&>span+span]:truncate [&>span+span]:text-right', {
   variants: {
      columns: { two: 'grid-cols-[auto_1fr]', three: 'grid-cols-[1fr_auto_19cqw]' },
      total: { true: 'text-sliced-total' }
   },
   defaultVariants: { columns: 'two' }
});

const day = (date: Date) => `${String(date.getUTCDate()).padStart(2, '0')}/${String(date.getUTCMonth() + 1).padStart(2, '0')}`;

export function ReceiptCard({ story, slug }: { story: SlicedPlayer; slug: string }) {
   const t = useTranslations('sliced');
   const f = useSlicedFormat();
   const { receipt } = story;
   const lines = [
      { key: 'notesCut', label: t('notes.label'), stat: story.notes.cut, show: f.int },
      { key: 'missRate', label: t('receipt.missRate'), stat: receipt.missRate, show: f.accuracy },
      { key: 'badCutRate', label: t('receipt.badCutRate'), stat: receipt.badCutRate, show: f.accuracy },
      { key: 'bombsHit', label: t('receipt.bombsHit'), stat: receipt.bombsHit, show: f.int },
      { key: 'wallsHit', label: t('receipt.wallsHit'), stat: receipt.wallsHit, show: f.int },
      { key: 'pauses', label: t('receipt.pauses'), stat: receipt.pauses, show: f.int },
      { key: 'timePaused', label: t('receipt.timePaused'), stat: receipt.timePausedSeconds, show: f.duration },
      { key: 'longestPause', label: t('receipt.longestPause'), stat: receipt.longestPauseSeconds, show: f.duration },
      { key: 'restarts', label: t('receipt.restarts'), stat: receipt.restarts, show: f.int },
      { key: 'quits', label: t('receipt.quits'), stat: receipt.quits, show: f.int },
      { key: 'fullCombos', label: t('receipt.fullCombos'), stat: receipt.fullCombos, show: f.int },
      { key: 'max115Streak', label: t('receipt.max115Streak'), stat: receipt.max115Streak, show: f.int }
   ];

   return (
      <CardShell>
         <Progress plain />
         <div className="clip-torn bg-sliced-paper font-pixel text-sliced-key leading-sliced-paper text-sliced-paper-ink relative z-2 mx-6 mt-8.5 px-4.5 pt-4 pb-6 uppercase">
            <img className="mx-auto mb-0.5 block h-8 w-auto" src="/scoresaber.svg" alt="" />
            <div className="text-sliced-heading leading-sliced-brand tracking-sliced-brand text-center">{t('scoreSaber')}</div>
            <div className="text-center">
               {t('receipt.range', { year: story.year, from: day(new Date(story.from)), to: day(new Date(new Date(story.to).getTime() - DAY_MS)) })}
            </div>
            <Rule />
            <div className={row()}>
               <span>{t('receipt.player')}</span>
               <span>
                  {story.player.name}
                  {story.player.rank !== null && ` #${f.int(story.player.rank)}`}
               </span>
            </div>
            <Rule />
            {lines.map(({ key, label, stat, show }) => (
               <div className={row({ columns: 'three' })} key={key}>
                  <span>{label}</span>
                  <span>{stat ? show(stat.value) : '--*'}</span>
                  <span className="flex justify-end">{stat && f.top(stat.top)}</span>
               </div>
            ))}
            <Rule />
            {story.artists && (
               <div className={row()}>
                  <span>{t('topArtist')}</span>
                  <span>{story.artists[0].name}</span>
               </div>
            )}
            {story.mappers && (
               <div className={row()}>
                  <span>{t('topMapper')}</span>
                  <span>{story.mappers[0].name}</span>
               </div>
            )}
            <MapLink map={story.topMap} className={row()}>
               <span>{t('topMap')}</span>
               <span>{story.topMap.songName}</span>
            </MapLink>
            <Rule />
            <div className={row({ total: true })}>
               <span>{t('netPP')}</span>
               <span>{f.signedPP(story.rank.netPP)}</span>
            </div>
            <Rule />
            {lines.some((line) => line.stat === null) && <div className="text-sliced-chip text-center">{t('receipt.footnote')}</div>}
            <Barcode value={`https://${SLICED_HOST}/${slug}`} />
            <div className="text-center">
               {SLICED_HOST}/{slug}
            </div>
         </div>
      </CardShell>
   );
}

function Rule() {
   return <hr className="border-sliced-paper-ink my-1.5 border-t-(length:--sliced-rule) border-dashed" />;
}

const barcodeSchema = z.object({ encodings: z.tuple([z.object({ data: z.string().regex(/^[01]+$/) })]) });

function Barcode({ value }: { value: string }) {
   const modules = Result.try(() => {
      const target = {};
      JsBarcode(target, value, { format: 'CODE128' });
      return barcodeSchema.parse(target).encodings[0].data;
   });
   if (Result.isError(modules)) return null;

   return (
      <svg
         className="fill-sliced-paper-ink mt-1.5 mb-1 block h-7 w-full [shape-rendering:crispEdges]"
         viewBox={`0 0 ${modules.value.length} 1`}
         preserveAspectRatio="none"
         role="img"
         aria-label={value}
      >
         {Array.from(modules.value.matchAll(/1+/g), (bar) => (
            <rect key={bar.index} x={bar.index} width={bar[0].length} height="1" />
         ))}
      </svg>
   );
}
