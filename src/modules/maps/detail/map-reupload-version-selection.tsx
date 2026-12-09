'use client';

import { useMemo, useTransition } from 'react';

import { Select as SelectPrimitive } from '@base-ui/react/select';
import { useRouter } from '@tanstack/react-router';
import { FaArchive } from 'react-icons/fa';
import { useLocale, useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel } from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import type { LeaderboardSearchParams } from '@/modules/maps/detail/map-leaderboard-view/map-leaderboard-view-types';
import { getDisplayLeaderboards } from '@/modules/maps/map-leaderboards';
import type { MapControllerGetMapByIdResponse } from '@/shared/api/generated/ApiParams';
import { Icons } from '@/shared/components/icons';

type ReuploadVersion = MapControllerGetMapByIdResponse['reuploadVersions'][number];
type VersionLeaderboard = ReuploadVersion['leaderboards'][number];

interface MapReuploadVersionSelectionProps {
   mapInfo: MapControllerGetMapByIdResponse;
   activeLeaderboardId: number;
   linkSearchParams?: LeaderboardSearchParams;
}

export function MapReuploadVersionSelection({ mapInfo, activeLeaderboardId, linkSearchParams }: MapReuploadVersionSelectionProps) {
   const t = useTranslations('map');
   const locale = useLocale();
   const router = useRouter();
   const [isLoading, startTransition] = useTransition();
   const dateFormatter = useMemo(() => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }), [locale]);
   const activeLeaderboard = mapInfo.leaderboards.find((leaderboard) => leaderboard.id === activeLeaderboardId) ?? mapInfo.leaderboards[0];
   const options = activeLeaderboard ? buildVersionOptions(mapInfo, activeLeaderboard, dateFormatter) : [];
   const activeOption =
      options.find((option) => option.mapId === mapInfo.id && option.leaderboardId === activeLeaderboardId) ??
      options.find((option) => option.mapId === mapInfo.id) ??
      options[0];
   const activeValue = activeOption?.value ?? '';
   const linkSearch = { ...linkSearchParams, page: linkSearchParams?.page ?? 1 };

   if (options.length <= 1 || !activeOption) return null;

   function handleValueChange(value: string | null) {
      if (!value) return;
      const option = options.find((candidate) => candidate.value === value);
      if (!option || option.value === activeValue) return;

      startTransition(async () => {
         await router.navigate({
            to: '/map/$id/difficulty/$leaderboardId',
            params: { id: option.mapId, leaderboardId: option.leaderboardId },
            search: linkSearch
         });
      });
   }

   return (
      <Select
         value={activeValue}
         items={options.map((option) => ({ value: option.value, label: option.label }))}
         onValueChange={handleValueChange}
         disabled={isLoading}
      >
         <Tooltip suppressFocusOpen>
            <TooltipTrigger
               render={
                  <SelectPrimitive.Trigger
                     aria-label={t('version')}
                     render={<Button variant="filter" size="icon-xs" pill className="cursor-pointer" />}
                  />
               }
            >
               {isLoading ? <Icons.spinner className="size-3 animate-spin" /> : <FaArchive className="size-2.5 shrink-0" />}
            </TooltipTrigger>
            <TooltipContent side="right">{t('version')}</TooltipContent>
         </Tooltip>
         <SelectContent alignItemWithTrigger={false} align="start">
            <SelectGroup>
               <SelectLabel>{t('version')}</SelectLabel>
               {options.map((option) => (
                  <SelectItem key={option.value} value={option.value} label={option.label} className="cursor-pointer">
                     <span className="truncate">{option.label}</span>
                  </SelectItem>
               ))}
            </SelectGroup>
         </SelectContent>
      </Select>
   );
}

function buildVersionOptions(
   mapInfo: MapControllerGetMapByIdResponse,
   activeLeaderboard: MapControllerGetMapByIdResponse['leaderboards'][number],
   dateFormatter: Intl.DateTimeFormat
) {
   return mapInfo.reuploadVersions.flatMap((version) => {
      const leaderboard = getVersionLeaderboard(version, activeLeaderboard);
      if (!leaderboard) return [];

      return [
         {
            value: `${version.id}:${leaderboard.id}`,
            mapId: version.id,
            leaderboardId: leaderboard.id,
            label: dateFormatter.format(new Date(version.createdAt))
         }
      ];
   });
}

function getVersionLeaderboard(version: ReuploadVersion, activeLeaderboard: VersionLeaderboard) {
   const displayLeaderboards = getDisplayLeaderboards(version.leaderboards, activeLeaderboard.gameMode);
   return (
      displayLeaderboards.find(
         (leaderboard) => leaderboard.rawDifficulty === activeLeaderboard.rawDifficulty && leaderboard.difficulty === activeLeaderboard.difficulty
      ) ??
      displayLeaderboards.find((leaderboard) => leaderboard.difficulty === activeLeaderboard.difficulty) ??
      displayLeaderboards[0]
   );
}
