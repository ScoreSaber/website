'use client';

import type { ReactNode } from 'react';

import { useLocation } from '@tanstack/react-router';
import { Result } from 'better-result';
import { Check, Hash } from 'lucide-react';
import { FaClock, FaDrum, FaLink, FaMusic } from 'react-icons/fa';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import type { LeaderboardSearchParams, MapLeaderboard } from '@/modules/maps/detail/map-leaderboard-view/map-leaderboard-view-types';
import { MapReuploadVersionSelection } from '@/modules/maps/detail/map-reupload-version-selection';
import { BeatSaverKeyPill } from '@/modules/maps/shared/beatsaver-key-pill';
import { LinkedNames } from '@/modules/search/search-link';
import type { MapControllerGetMapByIdResponse } from '@/shared/api/generated/ApiParams';
import { CopyButton } from '@/shared/components/copy-button';
import { FadeInImage } from '@/shared/components/fade-in-image';
import { Stat } from '@/shared/components/stat';
import { Time } from '@/shared/components/time';
import { cn, formatNumber } from '@/shared/format/helpers';
import { getStatusAccentClass } from '@/shared/format/styling';
import { isLeaderboardPersonalizationParam } from '@/shared/url-state/persisted-filter-preferences';

interface MapLeaderboardHeroProps {
   mapInfo: MapControllerGetMapByIdResponse;
   leaderboard: MapLeaderboard;
   linkSearchParams?: LeaderboardSearchParams;
}

export function MapLeaderboardHero({ mapInfo, leaderboard, linkSearchParams }: MapLeaderboardHeroProps) {
   const tc = useTranslations();
   const location = useLocation();
   const status = leaderboard.realm.leaderboardStatus;

   function getShareLink() {
      const url = new URL(location.href, window.location.origin);
      for (const key of Array.from(url.searchParams.keys()).filter(isLeaderboardPersonalizationParam)) {
         url.searchParams.delete(key);
      }
      return url.toString();
   }

   return (
      <div className="flex flex-col gap-1.5">
         <div className="flex min-w-0 flex-1 items-center gap-4 md:gap-5">
            <FadeInImage
               src={mapInfo.coverUrl}
               alt={mapInfo.songName}
               width={96}
               height={96}
               priority
               className="h-20 w-20 shrink-0 rounded-md object-cover shadow-md outline outline-1 outline-black/10 sm:h-24 sm:w-24 md:h-32 md:w-32 dark:outline-white/10"
            />

            <div className="flex min-w-0 flex-1 flex-col gap-1">
               <div className="flex items-center gap-1.5">
                  <span
                     className={cn(
                        'text-foreground inline-flex w-fit items-center rounded-full px-2 py-0.5 text-2xs font-semibold',
                        getStatusAccentClass(status)
                     )}
                  >
                     {status === 'RANKED'
                        ? tc('map.statusRanked')
                        : status === 'QUALIFIED'
                          ? tc('map.statusQualified')
                          : status === 'LOVED'
                            ? tc('map.statusLoved')
                            : tc('map.statusUnranked')}
                  </span>
                  <HeroCopyButton
                     copyAction={() => Result.tryPromise(() => navigator.clipboard.writeText(getShareLink()))}
                     icon={<FaLink className="size-2.5" />}
                     label={tc('map.copyShareLink')}
                     errorMessage={tc('map.shareLinkCopyFailed')}
                  />
                  <HeroCopyButton
                     value={mapInfo.hash}
                     icon={<Hash className="size-2.5" />}
                     label={tc('map.copyMapHash')}
                     errorMessage={tc('map.mapHashCopyFailed')}
                  />
                  <MapReuploadVersionSelection mapInfo={mapInfo} activeLeaderboardId={leaderboard.id} linkSearchParams={linkSearchParams} />
               </div>

               <h1 className="min-w-0 text-base leading-tight text-pretty sm:text-lg md:text-xl">
                  <span className="font-bold">
                     {mapInfo.songName}
                     {mapInfo.songSubName ? ` ${mapInfo.songSubName}` : ''}
                  </span>{' '}
                  <span className="text-muted-foreground text-sm font-normal md:text-base">
                     {tc('common.by')} <LinkedNames name={mapInfo.songAuthorName} />
                  </span>
               </h1>

               <p className="text-muted-foreground text-xs">
                  {tc('common.mappedBy')} <LinkedNames name={mapInfo.levelAuthorName} splitCommas />
               </p>

               <div className="mt-1 hidden md:block">
                  <MapStats mapInfo={mapInfo} />
               </div>
            </div>
         </div>

         <div className="md:hidden">
            <MapStats mapInfo={mapInfo} />
         </div>
      </div>
   );
}

type HeroCopyButtonProps = ({ value: string; copyAction?: never } | { value?: never; copyAction: () => Promise<Result<void, Error>> }) & {
   icon: ReactNode;
   label: string;
   errorMessage: string;
};

function HeroCopyButton({ icon, label, errorMessage, ...source }: HeroCopyButtonProps) {
   return (
      <CopyButton {...source} icon={icon} copiedIcon={<Check className="size-2.5" />} aria-label={label} title={label} errorMessage={errorMessage}>
         {({ buttonProps, icon: animatedIcon }) => (
            <Tooltip>
               <TooltipTrigger render={<Button {...buttonProps} variant="filter" size="icon-xs" pill className="cursor-pointer" />}>
                  {animatedIcon}
               </TooltipTrigger>
               <TooltipContent>{label}</TooltipContent>
            </Tooltip>
         )}
      </CopyButton>
   );
}

function MapStats({ mapInfo }: { mapInfo: MapControllerGetMapByIdResponse }) {
   const t = useTranslations();
   return (
      <div className="flex flex-wrap items-center gap-2">
         <Stat icon={FaDrum} label="BPM">
            {mapInfo.bpm}
         </Stat>
         <Stat icon={FaMusic} label={t('common.totalPlays')}>
            {formatNumber(mapInfo.totalScores)}
         </Stat>
         <Stat icon={FaClock} label={t('map.created')}>
            <Time date={mapInfo.createdAt} short />
         </Stat>
         {mapInfo.bsid && <BeatSaverKeyPill beatSaverKey={mapInfo.bsid} variant="copy" size="sm" className="bg-secondary/35 rounded-md" />}
      </div>
   );
}
