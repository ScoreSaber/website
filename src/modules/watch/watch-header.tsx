'use client';

import type { ReactNode } from 'react';

import { ExternalLink, RectangleHorizontal, RectangleVertical } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import { PlayerFollowButton } from '@/modules/player/operations/member/player-follow-button';
import { LiveAvatar } from '@/modules/player/shared/live-avatar';
import { LinkedNames } from '@/modules/search/search-link';
import { PlayerName } from '@/modules/social/player-name';
import type { Immersive } from '@/modules/watch/use-immersive';
import { CopyLinkButton } from '@/shared/components/copy-link-button';
import { CountryImage } from '@/shared/components/country-image';
import { FadeInImage } from '@/shared/components/fade-in-image';
import { formatNumber, formatPP } from '@/shared/format/helpers';
import type { PlayerRoleSource } from '@/shared/format/styling';

interface WatchHeaderProps {
   cover: string;
   title: ReactNode;
   subtitle?: ReactNode;
   count?: string;
   actions: ReactNode;
   player: PlayerRoleSource;
   stats?: { rank: number; totalPP: number };
}

export function WatchHeader({ cover, title, subtitle, count, actions, player, stats }: WatchHeaderProps) {
   return (
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
         <div className="flex min-w-0 flex-col gap-4">
            <div className="flex min-w-0 items-start gap-3">
               <div className="shrink-0">
                  <FadeInImage
                     src={cover}
                     alt=""
                     width={44}
                     height={44}
                     className="size-11 rounded-md object-cover outline outline-1 outline-black/10 dark:outline-white/10"
                  />
               </div>
               <div className="flex min-w-0 flex-col gap-1">
                  <h1 className="text-lg leading-tight font-bold *:align-middle *:not-last:mr-2 sm:text-xl">{title}</h1>
                  {subtitle && <p className="text-muted-foreground text-sm">{subtitle}</p>}
               </div>
            </div>
            <div className="flex items-center gap-3">
               <LiveAvatar player={player} size={44} />
               <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                     <CountryImage country={player.country} className="shrink-0" />
                     <PlayerName player={player} className="truncate" />
                  </div>
                  {stats && stats.rank > 0 && (
                     <p className="text-muted-foreground text-xs tabular-nums">
                        #{formatNumber(stats.rank)} · {formatPP(stats.totalPP)}pp
                     </p>
                  )}
               </div>
               <div className="shrink-0 empty:hidden max-sm:ml-auto">
                  <PlayerFollowButton playerId={player.id} />
               </div>
            </div>
         </div>
         <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
            {count && <span className="leading-tight tabular-nums sm:text-xl">{count}</span>}
            <div className="ml-auto flex gap-2">{actions}</div>
         </div>
      </div>
   );
}

export function MapCredits({ map }: { map: { songAuthorName: string; levelAuthorName: string } }) {
   const t = useTranslations('common');

   return (
      <>
         {t('by')} <LinkedNames name={map.songAuthorName} /> · {t('mappedBy')} <LinkedNames name={map.levelAuthorName} splitCommas />
      </>
   );
}

export function WatchActions({
   path,
   viewer,
   theatre = false,
   immersive,
   onTheatreAction
}: {
   path: string;
   viewer: { url: string; label: string } | null;
   theatre?: boolean;
   immersive: Immersive;
   onTheatreAction?: (theatre: boolean) => void;
}) {
   const t = useTranslations();

   return (
      <>
         <CopyLinkButton path={path} variant="secondary" />
         {viewer && (
            <>
               {immersive.offered && (
                  <>
                     <Button
                        type="button"
                        variant="secondary"
                        size="icon-sm"
                        pill
                        aria-label={t('score.watch.fullscreenPortrait')}
                        onClick={() => immersive.enter('portrait')}
                     >
                        <RectangleVertical />
                     </Button>
                     <Button
                        type="button"
                        variant="secondary"
                        size="icon-sm"
                        pill
                        aria-label={t('score.watch.fullscreenLandscape')}
                        onClick={() => immersive.enter('landscape')}
                     >
                        <RectangleHorizontal />
                     </Button>
                  </>
               )}
               {onTheatreAction && (
                  <Tooltip>
                     <TooltipTrigger
                        render={
                           <Button
                              type="button"
                              variant={theatre ? 'default' : 'secondary'}
                              size="icon-sm"
                              pill
                              aria-pressed={theatre}
                              aria-label={t('score.watch.theatre')}
                              className="hidden cursor-pointer @min-[52rem]:inline-flex"
                              onClick={() => onTheatreAction(!theatre)}
                           />
                        }
                     >
                        <RectangleHorizontal />
                     </TooltipTrigger>
                     <TooltipContent>{t('score.watch.theatre')}</TooltipContent>
                  </Tooltip>
               )}
               <Tooltip>
                  <TooltipTrigger
                     render={
                        <Button
                           nativeButton={false}
                           variant="secondary"
                           size="icon-sm"
                           pill
                           className="cursor-pointer"
                           aria-label={viewer.label}
                           render={<a href={viewer.url} target="_blank" rel="noopener noreferrer" />}
                        />
                     }
                  >
                     <ExternalLink />
                  </TooltipTrigger>
                  <TooltipContent>{viewer.label}</TooltipContent>
               </Tooltip>
            </>
         )}
      </>
   );
}
