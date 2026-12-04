import { cx } from 'class-variance-authority';
import { useTranslations } from 'use-intl';

import { Heat } from '@/modules/sliced/sliced-art';
import { canvasClass, Foot, Glitch, Slab } from '@/modules/sliced/sliced-card';
import { daysPlayed } from '@/modules/sliced/sliced-format';
import { Avatar, Flag } from '@/modules/sliced/sliced-links';
import type { SlicedPlayer } from '@/modules/sliced/sliced-schema';
import { RankChange, Summary } from '@/modules/sliced/sliced-summary';
import { Label } from '@/modules/sliced/sliced-text';

export function SlicedLinkCard({ story, slug }: { story: SlicedPlayer; slug: string }) {
   const t = useTranslations('sliced');

   return (
      <div className={cx(canvasClass, 'tone-scoresaber h-[630px] w-[1200px]')}>
         <Slab landscape />
         <div className="px-3.6 py-3.2 text-sliced-link-line absolute inset-0 z-2 grid grid-cols-[34cqw_1fr_31cqw] items-center gap-3">
            <div data-on-tone className="text-tone-ink">
               <Glitch text={t('title')} size={6.4} width={30} />
               <div className="font-pixel text-sliced-link-title leading-none font-medium">{story.year}</div>
               <div className="mt-2.6 gap-1.8 flex min-w-0 items-center">
                  <Avatar src={story.player.avatar} size="link" />
                  <div className="min-w-0">
                     <div className="font-pixel text-sliced-link-name leading-sliced-tight truncate font-medium uppercase">{story.player.name}</div>
                     <div className="font-pixel text-sliced-link-meta mt-0.5 font-medium">
                        <Flag country={story.player.country} /> <RankChange story={story} />
                     </div>
                  </div>
               </div>
            </div>
            <div className="pl-5">
               <Label size="link" className="mb-0.8">
                  {t('end.daysPlayed', { count: daysPlayed(story) })}
               </Label>
               <Heat from={story.from} plays={story.days.plays} landscape />
            </div>
            <div>
               <Summary story={story} layout="landscape" />
               <Foot slug={slug} landscape />
            </div>
         </div>
      </div>
   );
}
