'use client';

import { useTransition } from 'react';

import { Select as SelectPrimitive } from '@base-ui/react/select';
import { useRouter } from '@tanstack/react-router';
import { FaChartLine, FaChevronDown, FaCircle, FaGavel, FaMusic, FaStar } from 'react-icons/fa';
import { useTranslations } from 'use-intl';
import { z } from 'zod';

import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel } from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import type { LeaderboardSearchParams } from '@/modules/maps/detail/map-leaderboard-view/map-leaderboard-view-types';
import { getDisplayLeaderboards } from '@/modules/maps/map-leaderboards';
import { getActiveRankRequestLeaderboardIds } from '@/modules/rank-requests/lib/model';
import type { MapControllerGetMapByIdResponse } from '@/shared/api/generated/ApiParams';
import { Icons } from '@/shared/components/icons';
import { cn, formatNumber } from '@/shared/format/helpers';
import { getDifficultyLabel } from '@/shared/format/strings';
import { getDifficultyTextClass, getDifficultyTintClass } from '@/shared/format/styling';

const selectLeaderboardId = z.coerce.number().int().gt(0);

type MapDifficultyItem = MapControllerGetMapByIdResponse['leaderboards'][number];
type MapTranslator = ReturnType<typeof useTranslations<'map'>>;

interface MapDifficultySelectionProps {
   mapInfo: MapControllerGetMapByIdResponse;
   activeLeaderboardId: number;
   activeGameMode: string;
   linkSearchParams?: LeaderboardSearchParams;
   className?: string;
}

export function MapDifficultySelection({ mapInfo, activeLeaderboardId, activeGameMode, linkSearchParams, className }: MapDifficultySelectionProps) {
   const t = useTranslations('map');
   const router = useRouter();
   const [isLoading, startTransition] = useTransition();

   const sortedItems = getDisplayLeaderboards(mapInfo.leaderboards, activeGameMode);
   const activeItem = sortedItems.find((item) => item.id === activeLeaderboardId) ?? sortedItems[0];
   const activeRankRequestLeaderboardIds = getActiveRankRequestLeaderboardIds(mapInfo.rankRequest);
   const linkSearch = { ...linkSearchParams, page: linkSearchParams?.page ?? 1 };

   function handleValueChange(value: string | null) {
      if (!value) return;
      const result = selectLeaderboardId.safeParse(value);
      if (!result.success || result.data === activeLeaderboardId) return;

      startTransition(async () => {
         await router.navigate({
            to: '/map/$id/difficulty/$leaderboardId',
            params: { id: mapInfo.id, leaderboardId: result.data },
            search: linkSearch
         });
      });
   }

   return (
      <Select
         value={String(activeLeaderboardId)}
         items={sortedItems.map((item) => ({ value: String(item.id), label: getDifficultyLabel(item.difficulty) }))}
         onValueChange={handleValueChange}
         disabled={isLoading}
      >
         <SelectPrimitive.Trigger
            data-slot="select-trigger"
            className={cn(
               'focus-visible:border-ring focus-visible:ring-ring/50 flex h-auto w-auto min-w-0 cursor-default items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-xs whitespace-nowrap transition-colors duration-150 outline-none select-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50',
               getDifficultyTintClass(activeItem.difficulty),
               className
            )}
         >
            <span className="grid min-w-0 flex-1 grid-cols-[1fr_auto] items-center">
               <span className="col-start-1 row-start-1 flex min-w-0 items-center gap-1.5">
                  <DifficultyItemContent
                     item={activeItem}
                     isActive
                     hasActiveRankRequest={activeRankRequestLeaderboardIds.has(activeItem.id)}
                     t={t}
                     tooltipCursorClass="cursor-default"
                     scoreStatsClassName="hidden md:flex"
                  />
               </span>
               <span className="col-start-2 row-start-1 ml-1.5">
                  {isLoading ? <Icons.spinner className="size-3 animate-spin" /> : <FaChevronDown className="size-2.5 shrink-0 opacity-70" />}
               </span>
            </span>
         </SelectPrimitive.Trigger>
         <SelectContent alignItemWithTrigger={false} align="start">
            <SelectGroup>
               <SelectLabel>{t('difficulty')}</SelectLabel>
               {sortedItems.map((item) => (
                  <SelectItem key={item.id} value={String(item.id)} label={getDifficultyLabel(item.difficulty)} className="cursor-pointer">
                     <DifficultyItemContent
                        item={item}
                        isActive={item.id === activeLeaderboardId}
                        hasActiveRankRequest={activeRankRequestLeaderboardIds.has(item.id)}
                        t={t}
                     />
                  </SelectItem>
               ))}
            </SelectGroup>
         </SelectContent>
      </Select>
   );
}

function DifficultyItemContent({
   item,
   isActive,
   hasActiveRankRequest,
   t,
   tooltipCursorClass,
   scoreStatsClassName
}: {
   item: MapDifficultyItem;
   isActive: boolean;
   hasActiveRankRequest: boolean;
   t: MapTranslator;
   tooltipCursorClass?: string;
   scoreStatsClassName?: string;
}) {
   const hasStars = item.realm.leaderboardStatus === 'RANKED' && item.realm.stars > 0;

   return (
      <>
         <FaCircle className={cn('size-1.5 shrink-0', getDifficultyTextClass(item.difficulty))} />
         <span className="text-xs">{getDifficultyLabel(item.difficulty)}</span>
         {hasActiveRankRequest && (
            <Tooltip>
               <TooltipTrigger
                  delay={500}
                  render={<span className={cn('text-link flex items-center', tooltipCursorClass)} aria-label={t('activeRankRequest')} />}
               >
                  <FaGavel className="size-2.5" />
               </TooltipTrigger>
               <TooltipContent>{t('activeRankRequest')}</TooltipContent>
            </Tooltip>
         )}

         <span className={cn('ml-auto flex items-center gap-2', isActive ? 'text-foreground/70' : 'text-muted-foreground/60')}>
            {hasStars && (
               <span className="flex items-center gap-0.5">
                  <FaStar className="size-2" />
                  <span className="text-3xs">{item.realm.stars.toFixed(2)}</span>
               </span>
            )}
            <Tooltip>
               <TooltipTrigger delay={1200} render={<span className={cn('flex items-center gap-0.5', scoreStatsClassName, tooltipCursorClass)} />}>
                  <FaMusic className="size-2" />
                  <span className="text-3xs">{formatNumber(item.totalScores)}</span>
               </TooltipTrigger>
               <TooltipContent>{t('totalScores')}</TooltipContent>
            </Tooltip>
            {item.dailyScores > 0 && (
               <Tooltip>
                  <TooltipTrigger delay={1200} render={<span className={cn('flex items-center gap-0.5', scoreStatsClassName, tooltipCursorClass)} />}>
                     <FaChartLine className="size-2" />
                     <span className="text-3xs">+{formatNumber(item.dailyScores)}</span>
                  </TooltipTrigger>
                  <TooltipContent>{t('scoresToday')}</TooltipContent>
               </Tooltip>
            )}
         </span>
      </>
   );
}
