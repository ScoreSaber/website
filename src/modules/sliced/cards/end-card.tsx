import { cx } from 'class-variance-authority';
import { useTranslations } from 'use-intl';

import { Heat } from '@/modules/sliced/sliced-art';
import { CardBottom, CardTop, Foot, Glitch, SlicedCard, Spacer } from '@/modules/sliced/sliced-card';
import { daysPlayed } from '@/modules/sliced/sliced-format';
import { Avatar, Flag, linkHoverText, PlayerLink } from '@/modules/sliced/sliced-links';
import type { SlicedPlayer } from '@/modules/sliced/sliced-schema';
import { RankChange, Summary } from '@/modules/sliced/sliced-summary';
import { Label, Title } from '@/modules/sliced/sliced-text';
import type { Tone } from '@/modules/sliced/sliced-tone';

export function EndCard({ story, slug, tone }: { story: SlicedPlayer; slug: string; tone: Tone }) {
   const t = useTranslations('sliced');

   return (
      <SlicedCard tone={tone} slab={64} seed={20}>
         <CardTop>
            <div className="flex min-w-0 items-center justify-between gap-3">
               <Glitch text={t('title')} size={11} width={50} inRow />
               <span className="font-pixel text-sliced-end-year leading-none font-medium">{story.year}</span>
            </div>
            <PlayerLink id={story.player.id} className="mt-7 flex min-w-0 items-center gap-4">
               <Avatar src={story.player.avatar} size="end" />
               <div className="min-w-0">
                  <Title size="player" className={cx('truncate', linkHoverText)}>
                     {story.player.name}
                  </Title>
                  <div className="font-pixel text-sliced-name mt-1.5 font-medium">
                     <Flag country={story.player.country} /> <RankChange story={story} />
                  </div>
               </div>
            </PlayerLink>
         </CardTop>
         <CardBottom>
            <Label className="mb-2">{t('end.daysPlayed', { count: daysPlayed(story) })}</Label>
            <Heat from={story.from} plays={story.days.plays} />
            <Spacer />
            <Summary story={story} layout="portrait" />
            <Foot slug={slug} />
         </CardBottom>
      </SlicedCard>
   );
}
