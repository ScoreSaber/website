'use client';

import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { ArrowRight, Download, Star, Target, TrendingUp } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import { savePlaylist } from '@/modules/maps/shared/save-playlist';
import { ScoreCardSurface } from '@/modules/scores/score-card-surface';
import { SongInfoCard } from '@/modules/songs/song-info-card';
import { api } from '@/shared/api/ApiInstance';
import type { SuggestionsControllerGetSuggestionsResponse } from '@/shared/api/generated/ApiParams';
import { Pagination } from '@/shared/components/pagination';
import { Stat } from '@/shared/components/stat';
import { buildSongInfoProps, formatAccuracy, formatPP } from '@/shared/format/helpers';
import { ApiRequestError, queryApiData } from '@/shared/result/api';
import { navigateToRoute, type RouteLocation } from '@/shared/url-state/route-location';

const PAGE_SIZE = 8;
const STALE_TIME_MS = 10 * 60 * 1000;

export type SuggestionList = 'next' | 'improve';
type Suggestion = SuggestionsControllerGetSuggestionsResponse['playNext'][number];

interface PlayerSuggestionsProps<TLocation> {
   playerId: string;
   playerName: string;
   list: SuggestionList;
   page: number;
   getLocation: (list: SuggestionList, page?: number) => RouteLocation<TLocation>;
}

export function PlayerSuggestions<TLocation>({ playerId, playerName, list, page, getLocation }: PlayerSuggestionsProps<TLocation>) {
   const t = useTranslations();
   const router = useRouter();
   const query = useQuery({
      queryKey: ['playerSuggestions', playerId],
      queryFn: () => queryApiData(api.player.suggestionsControllerGetSuggestions({ id: playerId })),
      staleTime: STALE_TIME_MS,
      retry: false
   });
   const suggestions = list === 'next' ? query.data?.playNext : query.data?.improve;

   async function downloadPlaylist(items: Suggestion[]) {
      const { buildPlaylist } = await import('@/modules/maps/shared/playlist');
      savePlaylist(
         buildPlaylist({
            songs: items.map(({ leaderboard: { map, difficulty } }) => ({
               map,
               difficulty: { characteristic: difficulty.gameMode.replace('Solo', ''), name: difficulty.rawDifficulty.split('_')[1] }
            })),
            title: `${list === 'next' ? 'Play next' : 'Improve'} for ${playerName}`,
            source: `scoresaber.com/u/${playerId}`
         })
      );
   }

   return (
      <div>
         <div className="flex flex-wrap items-center justify-center gap-3">
            <Tabs value={list} onValueChange={(value: SuggestionList) => void navigateToRoute(router, getLocation(value), { resetScroll: false })}>
               <TabsList variant="line">
                  <TabsTrigger value="next" className="cursor-pointer">
                     {t('player.playNext')}
                  </TabsTrigger>
                  <TabsTrigger value="improve" className="cursor-pointer">
                     {t('player.improve')}
                  </TabsTrigger>
               </TabsList>
            </Tabs>
            <Button
               variant="secondary"
               size="sm"
               className="cursor-pointer"
               disabled={!suggestions?.length}
               onClick={() => suggestions && void downloadPlaylist(suggestions)}
            >
               <Download data-icon="inline-start" />
               {t('map.downloadPlaylist')}
            </Button>
         </div>
         <p className="text-muted-foreground mt-2 mb-4 text-center text-xs">{t('player.suggestionsExperimental')}</p>
         <SuggestionResults query={query} suggestions={suggestions} page={page} getPageLocation={(nextPage) => getLocation(list, nextPage)} />
      </div>
   );
}

function SuggestionResults<TLocation>({
   query: { data, error, refetch, isFetching },
   suggestions,
   page,
   getPageLocation
}: {
   query: UseQueryResult<SuggestionsControllerGetSuggestionsResponse>;
   suggestions?: Suggestion[];
   page: number;
   getPageLocation: (page: number) => RouteLocation<TLocation>;
}) {
   const t = useTranslations();

   if (!data && !error) {
      return (
         <div className="flex flex-col gap-2" aria-busy>
            {Array.from({ length: PAGE_SIZE }, (_, index) => (
               <div key={index} className="bg-secondary/35 h-50 rounded-md lg:h-20" />
            ))}
         </div>
      );
   }

   if (!data || !suggestions) {
      const limited = error instanceof ApiRequestError && error.status === 429;
      return (
         <div className="text-muted-foreground flex flex-col items-center gap-3 py-16">
            <p className="text-sm font-medium">{limited ? t('player.suggestionsLimited') : t('player.suggestionsFailed')}</p>
            <Button variant="secondary" size="sm" disabled={isFetching} onClick={() => void refetch()}>
               {t('common.retry')}
            </Button>
         </div>
      );
   }

   if (suggestions.length === 0) {
      return (
         <div className="text-muted-foreground flex flex-col items-center gap-2 py-16">
            <Target className="size-8 opacity-20" />
            <p className="text-sm font-medium">{t('player.noSuggestions')}</p>
            {data.playNext.length + data.improve.length === 0 && <p className="text-xs opacity-60">{t('player.noSuggestionsDesc')}</p>}
         </div>
      );
   }

   const currentPage = Math.min(page, Math.ceil(suggestions.length / PAGE_SIZE));
   return (
      <div>
         <div className="flex flex-col gap-2">
            {suggestions.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE).map((suggestion) => (
               <SuggestionCard key={suggestion.leaderboard.id} suggestion={suggestion} />
            ))}
         </div>
         {suggestions.length > PAGE_SIZE && (
            <div className="mt-4 flex justify-center">
               <Pagination
                  totalItems={suggestions.length}
                  pageSize={PAGE_SIZE}
                  currentPage={currentPage}
                  getPageLocation={getPageLocation}
                  scroll={false}
               />
            </div>
         )}
      </div>
   );
}

function SuggestionCard({ suggestion }: { suggestion: Suggestion }) {
   const t = useTranslations();
   const { leaderboard, accuracy, pp, gain, current } = suggestion;
   const accuracyStat = (
      <Stat icon={Target} className="border-status-warning/40 bg-status-warning/10 cursor-default" valueClassName="text-score-accuracy-good" />
   );
   const gainStat = (
      <Stat
         icon={TrendingUp}
         className="border-status-success/40 bg-status-success/10 cursor-default"
         iconClassName="text-status-success"
         valueClassName="text-status-success"
      />
   );

   return (
      <ScoreCardSurface coverUrl={leaderboard.map.coverUrl} className="p-3">
         <div className="flex flex-col items-center justify-between gap-2 lg:flex-row lg:gap-4">
            <SongInfoCard {...buildSongInfoProps(leaderboard)} showCreatedDate={false} tapTarget className="max-w-full min-w-0" />
            <div className="flex shrink-0 cursor-default flex-col items-center gap-1 lg:items-end">
               <div className="flex gap-2">
                  <Tooltip>
                     <TooltipTrigger render={accuracyStat}>
                        {current && <Previous value={formatAccuracy(current.accuracy * 100)} />}
                        {formatAccuracy(accuracy * 100)}
                     </TooltipTrigger>
                     <TooltipContent>{t('player.suggestedAccuracy')}</TooltipContent>
                  </Tooltip>
                  <Stat icon={Star} className="border-score-pp bg-score-pp/10" iconClassName="text-score-pp">
                     {current && <Previous value={formatPP(current.pp)} />}
                     {formatPP(pp)}pp
                  </Stat>
               </div>
               <Tooltip>
                  <TooltipTrigger render={gainStat}>+{formatPP(gain)}pp</TooltipTrigger>
                  <TooltipContent>{t('player.suggestedGain')}</TooltipContent>
               </Tooltip>
            </div>
         </div>
      </ScoreCardSurface>
   );
}

function Previous({ value }: { value: string }) {
   return (
      <span className="text-muted-foreground font-normal">
         {value}
         <ArrowRight className="mx-1 inline size-3 opacity-60" />
      </span>
   );
}
