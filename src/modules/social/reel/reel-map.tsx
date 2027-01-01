'use client';

import type { ReactNode } from 'react';

import { Link, linkOptions } from '@tanstack/react-router';
import { Hash } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { LinkedNames } from '@/modules/search/search-link';
import { MapTitle } from '@/modules/social/feed-post';
import { DifficultyPill } from '@/modules/songs/difficulty-pill';
import type { FeedControllerGetFeedDataItem } from '@/shared/api/generated/ApiParams';
import { CopyButton } from '@/shared/components/copy-button';
import { FadeInImage } from '@/shared/components/fade-in-image';

type FeedMap = NonNullable<FeedControllerGetFeedDataItem['leaderboard']>['map'];

interface ReelMapProps {
   map: Pick<FeedMap, 'id' | 'hash' | 'bsid' | 'songName' | 'songSubName' | 'songAuthorName' | 'levelAuthorName' | 'coverUrl'>;
   leaderboardId?: number;
   difficulty?: { label: string; rank: number; stars?: number };
   rank?: number;
   stats?: ReactNode;
}

export function ReelMap({ map, leaderboardId, difficulty, rank, stats }: ReelMapProps) {
   const t = useTranslations();
   const target =
      leaderboardId === undefined
         ? linkOptions({ to: '/map/$id', params: { id: map.id }, search: { page: 1 } })
         : linkOptions({ to: '/map/$id/difficulty/$leaderboardId', params: { id: map.id, leaderboardId }, search: { page: 1 } });

   return (
      <div className="flex min-w-0 items-center gap-2.5">
         <Link {...target} className="shrink-0">
            <FadeInImage src={map.coverUrl} alt="" width={44} height={44} className="size-11 rounded-md object-cover" />
         </Link>
         <div className="flex min-w-0 flex-col gap-0.5">
            <div className="flex min-w-0 items-center gap-2">
               <p className="text-muted-foreground truncate text-sm">
                  <Link {...target} className="text-foreground font-semibold">
                     <MapTitle rank={rank} title={[map.songName, map.songSubName].filter(Boolean).join(' ')} />
                  </Link>{' '}
                  {t('common.by')} <LinkedNames name={map.songAuthorName} linkClassName="font-normal text-inherit" />
               </p>
               {difficulty?.label && (
                  <DifficultyPill
                     className="static max-w-none shrink-0"
                     difficultyValue={difficulty.rank}
                     difficultyName={difficulty.label}
                     starValue={difficulty.stars}
                  />
               )}
            </div>
            <div className="flex min-w-0 items-center gap-2">
               <p className="text-muted-foreground truncate text-xs first-letter:uppercase">
                  {t('common.mappedBy')} <LinkedNames name={map.levelAuthorName} splitCommas />
               </p>
               <a
                  href={`https://beatsaver.com/maps/${map.bsid}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t('feed.openBeatSaver')}
                  className="shrink-0"
               >
                  <img src="/beatsaver.svg" alt="" className="size-3.5" />
               </a>
               <CopyButton
                  value={map.hash}
                  icon={<Hash />}
                  size="sm"
                  aria-label={t('map.copyMapHash')}
                  errorMessage={t('map.mapHashCopyFailed')}
                  className="shrink-0"
               />
            </div>
            {stats && <div className="flex gap-2 text-xs font-semibold tabular-nums">{stats}</div>}
         </div>
      </div>
   );
}
