import type { CSSProperties, ReactNode } from 'react';

import { cx } from 'class-variance-authority';
import { useTranslations } from 'use-intl';

import { topPlayBeaten, useSlicedFormat } from '@/modules/sliced/sliced-format';
import { Flag, linkText, MapLink } from '@/modules/sliced/sliced-links';
import type { SlicedMap, SlicedPlayer } from '@/modules/sliced/sliced-schema';
import { Label, LineDots, LineLabel, lineRow, Lines, LineValue } from '@/modules/sliced/sliced-text';

const FULL_LINE_CHARS = { portrait: 32.8, landscape: 24.2 };
const TILE_FIT = { portrait: { cqw: 6.2, chars: 10.3 }, landscape: { cqw: 2.8, chars: 7.6 } };
const ASIDE_EM = 0.55;

type Layout = keyof typeof FULL_LINE_CHARS;
type FitStyle = CSSProperties & { '--fit': string };

export function RankChange({ story }: { story: SlicedPlayer }) {
   const f = useSlicedFormat();
   const { start, end } = story.rank;
   return (
      <>
         {start !== null && `#${f.int(start)} → `}
         {end === null ? '--' : `#${f.int(end)}`}
      </>
   );
}

function FitLine({ label, value, map, layout }: { label: string; value: string; map?: SlicedMap; layout: Layout }) {
   const landscape = layout === 'landscape';
   const fit: FitStyle = { '--fit': `calc(1em * max(0.45, min(1, (${FULL_LINE_CHARS[layout]} - ${label.length}) / ${value.length})))` };
   const row = (
      <>
         <LineLabel>{label}</LineLabel>
         <LineDots landscape={landscape} />
         <LineValue className={cx('text-(length:--fit)', map && linkText)} style={fit}>
            {value}
         </LineValue>
      </>
   );
   return map ? (
      <MapLink map={map} className={lineRow({ landscape })}>
         {row}
      </MapLink>
   ) : (
      <div className={lineRow({ landscape })}>{row}</div>
   );
}

function Tile({ label, length, layout, children }: { label: string; length: number; layout: Layout; children: ReactNode }) {
   const landscape = layout === 'landscape';
   const { cqw, chars } = TILE_FIT[layout];
   const fit: FitStyle = { '--fit': `calc(${cqw}cqw * min(1, ${chars} / ${length}))` };
   return (
      <div
         className={cx(
            'min-w-0 border-sliced-edge',
            landscape ? 'border-(length:--sliced-hairline) px-1.3 py-0.9' : 'border-(length:--sliced-rule) px-2.6 py-1.8'
         )}
      >
         <Label size={landscape ? 'linkTile' : 'tile'}>{label}</Label>
         <b className="font-pixel leading-sliced-snug block truncate text-(length:--fit) font-medium" style={fit}>
            {children}
         </b>
      </div>
   );
}

export function Summary({ story, layout }: { story: SlicedPlayer; layout: Layout }) {
   const t = useTranslations('sliced');
   const f = useSlicedFormat();
   const landscape = layout === 'landscape';
   const atRank = ` ${t('end.atRank')}`;
   const beaten = story.topPlay && f.beaten(topPlayBeaten(story.topPlay));
   const closeCalls = story.closeCalls && f.int(story.closeCalls.good);
   const netPP = f.signedPP(story.rank.netPP);

   return (
      <>
         <Lines spacing={landscape ? 'landscape' : 'card'}>
            {story.mappers && <FitLine label={t('topMapper')} value={story.mappers[0].name} layout={layout} />}
            {story.artists && <FitLine label={t('topArtist')} value={story.artists[0].name} layout={layout} />}
            <FitLine label={t('topMap')} value={story.topMap.songName} map={story.topMap} layout={layout} />
         </Lines>
         <div className={cx('grid grid-cols-2', landscape ? 'mt-1.4 gap-0.8' : 'mt-3 gap-1.6')}>
            {story.twin && (
               <Tile label={t('twin.label')} length={story.twin.player.name.length + 2} layout={layout}>
                  {story.twin.player.name} <Flag country={story.twin.player.country} small={landscape} />
               </Tile>
            )}
            {closeCalls && (
               <Tile label={t('closeCalls.label')} length={closeCalls.length} layout={layout}>
                  {closeCalls}
               </Tile>
            )}
            {beaten && (
               <Tile label={t('end.topPlayBeats')} length={beaten.length + ASIDE_EM * atRank.length} layout={layout}>
                  {beaten}
                  <small className="text-sliced-aside text-sliced-muted">{atRank}</small>
               </Tile>
            )}
            <Tile label={t('netPP')} length={netPP.length} layout={layout}>
               {netPP}
            </Tile>
         </div>
      </>
   );
}
