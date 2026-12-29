import { Fragment, useEffect, useRef, type ReactNode } from 'react';

import { createFileRoute, linkOptions } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { Result } from 'better-result';
import { FaTrophy } from 'react-icons/fa';
import { useTranslations } from 'use-intl';
import { z } from 'zod';

import { Separator } from '@/components/ui/separator';

import { useAuth } from '@/modules/auth';
import { readAuthCookie } from '@/modules/auth/actions/session.server';
import { PlayerChartLazy } from '@/modules/player/chart/player-chart-lazy';
import { getSortedPlayerHistory } from '@/modules/player/chart/player-chart-model';
import { computeDenyahSections, isDenyah } from '@/modules/player/denyah/denyah';
import { DenyahCursorTrail } from '@/modules/player/denyah/denyah-cursor-trail';
import { DenyahModeProvider } from '@/modules/player/denyah/denyah-mode-context';
import { DenyahPageEffects } from '@/modules/player/denyah/denyah-page-effects';
import { PlayerEventCard } from '@/modules/player/events/player-event-card';
import { getPlayerEvents } from '@/modules/player/events/player-events.server';
import { PlayerActions } from '@/modules/player/operations/player-actions';
import { PlayerBioSection } from '@/modules/player/profile/player-bio-section';
import { PlayerPinnedScoresSection } from '@/modules/player/profile/player-pinned-scores-section';
import { PlayerProfileAccentScope } from '@/modules/player/profile/player-profile-accent-scope';
import { PlayerProfileCustomization, type PlayerProfileCustomizationView } from '@/modules/player/profile/player-profile-customization';
import { PlayerProfileHeader } from '@/modules/player/profile/player-profile-header';
import { PlayerScoresList } from '@/modules/player/profile/player-scores-list';
import { PlayerScoresToolbar } from '@/modules/player/profile/player-scores-toolbar';
import { PlayerSuggestions, type SuggestionList } from '@/modules/player/profile/player-suggestions';
import type { CssVariables } from '@/modules/player/shared/css-variables';
import { versionedImageUrl } from '@/modules/player/shared/player-avatar';
import type {
   AdminUserControllerGetActiveBanResponse,
   PlayerControllerGetPlayerResponse,
   PlayerControllerGetPlayerScoresDataItem,
   PlayerControllerGetPlayerScoresSort
} from '@/shared/api/generated/ApiParams';
import { ppv3Selected } from '@/shared/api/realm';
import { api, publicApi } from '@/shared/api/server-api';
import { NotFoundCard } from '@/shared/components/error/not-found-card';
import { PageError } from '@/shared/components/error/page-error';
import { Time } from '@/shared/components/time';
import { cn, formatAccuracy, formatNumber, formatPP } from '@/shared/format/helpers';
import Permissions from '@/shared/permissions';
import { apiResult, optionalApi, optionalApiData, pageApiData } from '@/shared/result/api';
import { sanitizeRichTextHtml } from '@/shared/rich-text/server';
import { buildSeoHead } from '@/shared/seo/metadata';
import { isPageNumber, isPlayerId, isVanitySlug, ScoreEnum, requestOrNotFound } from '@/shared/url-state/params';
import type { SearchParamsRecord } from '@/shared/url-state/search-params';
import { SetPageBackground } from '@/shell/background/page-background-provider';

const playerParamsSchema = z.object({
   playerId: z.string().refine((value) => isPlayerId.safeParse(value).success || isVanitySlug.safeParse(value.toLowerCase()).success)
});

const playerSearchSchema = z.object({
   sort: ScoreEnum.optional(),
   page: isPageNumber.optional(),
   search: z.string().min(3).max(64).optional(),
   suggestions: z.enum(['next', 'improve']).optional()
});

type PlayerProfileSearch = SearchParamsRecord & {
   sort?: PlayerControllerGetPlayerScoresSort;
   page?: number;
   search?: string;
   suggestions?: SuggestionList;
};

type BanMetadataAccess = { visible: false } | { visible: true; record: AdminUserControllerGetActiveBanResponse };

const denyahVariables: CssVariables = {
   '--denyah-font': '"Comic Sans MS", "Comic Sans", "Chalkboard SE", cursive',
   '--denyah-filter': 'hue-rotate(180deg) blur(0.4px) saturate(0.85) contrast(1.06)'
};

const getPlayerProfilePageData = createServerFn({ method: 'GET' })
   .validator((data: { playerId: string; search: PlayerProfileSearch }) => data)
   .handler(async ({ data }) => {
      const token = readAuthCookie();
      const profileApi = token ? api : publicApi;
      const playerId = isPlayerId.safeParse(data.playerId).success ? data.playerId : data.playerId.toLowerCase();

      const [profileResult, scores, connections] = await Promise.all([
         pageApiData(profileApi.player.playerControllerGetPlayerProfile({ id: playerId })),
         optionalApiData(
            profileApi.player.playerControllerGetPlayerScores({
               id: playerId,
               limit: 8,
               page: data.search.page ?? 1,
               sort: data.search.sort ?? 'top',
               search: data.search.search
            })
         ),
         token ? optionalApi(api.user.userControllerGetConnections().then((r) => r.data)) : null
      ]);

      let banMetadata: BanMetadataAccess = { visible: false };
      if (!profileResult.ok) {
         return {
            result: profileResult,
            scores: null,
            history: null,
            aliases: [],
            patreonConnected: false,
            events: [],
            sanitizedBio: '',
            banMetadata
         };
      }

      const { player, history, aliases } = profileResult.data;
      if (token && player.banned) {
         const result = await apiResult(api.adminUser.adminUserControllerGetActiveBan({ id: player.id }, { cache: 'no-store' }));
         if (Result.isOk(result)) banMetadata = { visible: true, record: result.value.data };
      }

      return {
         result: { ok: true, data: player },
         scores,
         history,
         aliases,
         patreonConnected: connections?.some((connection) => connection.provider === 'PATREON' && connection.state === 'CONNECTED') ?? false,
         events: await getPlayerEvents(player.id),
         sanitizedBio: sanitizeRichTextHtml(player.bio ?? ''),
         banMetadata
      };
   });

type PlayerProfilePageData = Awaited<ReturnType<typeof getPlayerProfilePageData>>;

export const Route = createFileRoute('/u/$playerId')({
   params: {
      parse: (params) => requestOrNotFound(playerParamsSchema.safeParse(params))
   },
   validateSearch: (search): PlayerProfileSearch => requestOrNotFound(playerSearchSchema.safeParse(search)),
   loaderDeps: ({ search: { suggestions, page, ...search } }) => ({ ...search, page: suggestions && ppv3Selected() ? undefined : page }),
   loader: ({ params, deps }) => getPlayerProfilePageData({ data: { playerId: params.playerId, search: deps } }),
   head: ({ loaderData }) => buildPlayerProfileHead(loaderData),
   notFoundComponent: () => <NotFoundCard titleKey="playerNotFound" descriptionKey="playerNotFoundDesc" />,
   component: PlayerRoute
});

function PlayerRoute() {
   const { playerId } = Route.useParams();
   const search = Route.useSearch();
   const { result, scores, history, aliases, patreonConnected, events, sanitizedBio, banMetadata } = Route.useLoaderData();
   const t = useTranslations();
   const { user } = useAuth();
   const denyahContainerRef = useRef<HTMLDivElement | null>(null);

   useVanityBrowserUrl(result.ok ? result.data.vanity : null);

   if (!result.ok) return <PageError status={result.status} />;

   const player = result.data;
   const restricted = (player.banned || player.silenced) && !Permissions.checkPermissionNumber(user?.permissions ?? 0, Permissions.security.ADMIN);
   const denyahMode = isDenyah(player.id);
   const currentDenyahSection =
      denyahMode && history?.length ? computeDenyahSections(getSortedPlayerHistory(history).map((entry) => entry.rank)).at(-1) : undefined;

   return (
      <DenyahModeProvider value={denyahMode}>
         <div className="relative flex-1 overflow-hidden">
            <div
               ref={denyahContainerRef}
               className={cn(
                  'app-container relative z-10 p-4 md:p-8',
                  denyahMode &&
                     'font-(family-name:--denyah-font) filter-(--denyah-filter) rotate-2 cursor-wait [-webkit-font-smoothing:none] [image-rendering:pixelated]'
               )}
               style={denyahMode ? denyahVariables : undefined}
            >
               {denyahMode && (
                  <DenyahPageEffects
                     targetRef={denyahContainerRef}
                     backgroundImage={currentDenyahSection ? `/images/denyah-${currentDenyahSection.isGood ? 'good' : 'bad'}.png` : player.avatar}
                  />
               )}
               <PlayerProfileCustomization player={player} patreonConnected={patreonConnected}>
                  {({ extraActions, profileCustomization, renderScoreAction }) => {
                     const profileBackgroundImage = profileCustomization.backgroundImage
                        ? versionedImageUrl(profileCustomization.backgroundImage, profileCustomization.backgroundImageVersion)
                        : null;

                     return (
                        <PlayerProfileAccentScope customization={profileCustomization}>
                           {denyahMode ? (
                              <DenyahCursorTrail />
                           ) : (
                              <SetPageBackground
                                 src={profileBackgroundImage ?? player.avatar}
                                 candidates={profileBackgroundImage ? [profileBackgroundImage, player.avatar] : [player.avatar]}
                              />
                           )}
                           <PlayerProfileHeader
                              player={player}
                              aliases={aliases}
                              customization={profileCustomization}
                              actions={
                                 <PlayerActions
                                    playerId={player.id}
                                    playerBanned={player.banned}
                                    playerSilenced={player.silenced}
                                    playerPermissions={player.permissions}
                                    playerRole={player.role}
                                    mergeTarget={player}
                                    extraActions={extraActions}
                                 />
                              }
                           >
                              {(player.banned || restricted) && (
                                 <div className="py-6 text-center">
                                    <div aria-hidden className="via-destructive/15 mb-4 h-px w-full bg-linear-to-r from-transparent to-transparent" />
                                    {restricted && (
                                       <p className="text-muted-foreground text-sm">
                                          {t(player.banned ? 'player.bannedProfileUnavailable' : 'player.heldProfileUnavailable')}
                                       </p>
                                    )}
                                    {banMetadata.visible && <BanMetadataCard record={banMetadata.record} />}
                                 </div>
                              )}
                              {!restricted && events.map((event) => <PlayerEventCard key={event.accountId} event={event} className="mt-5" />)}
                              {!restricted &&
                                 buildProfileSections({
                                    player,
                                    history,
                                    scores,
                                    playerId,
                                    search,
                                    sanitizedBio,
                                    profileCustomization,
                                    renderScoreAction
                                 }).map((section, index) => <Fragment key={section.id}>{section.render(index > 0)}</Fragment>)}
                           </PlayerProfileHeader>
                        </PlayerProfileAccentScope>
                     );
                  }}
               </PlayerProfileCustomization>
            </div>
         </div>
      </DenyahModeProvider>
   );
}

function useVanityBrowserUrl(vanity: string | null) {
   useEffect(() => {
      if (!vanity) return;

      const nextPathname = `/u/${vanity}`;
      if (window.location.pathname === nextPathname) return;

      window.history.replaceState(window.history.state, '', `${nextPathname}${window.location.search}${window.location.hash}`);
   }, [vanity]);
}

function BanMetadataCard({ record }: { record: AdminUserControllerGetActiveBanResponse }) {
   const t = useTranslations();

   return (
      <div className="border-destructive/25 bg-destructive/5 mx-auto mt-4 max-w-2xl rounded-md border p-4 text-left">
         {record ? (
            <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
               <BanMetadata label={t('player.reason')}>{record.reason}</BanMetadata>
               <BanMetadata label={t('player.banMetadata.created')}>
                  <Time date={record.createdAt} />
               </BanMetadata>
               <BanMetadata label={t('player.internalNotes')}>{record.notes || t('player.banMetadata.none')}</BanMetadata>
               <BanMetadata label={t('player.banMetadata.automaticUnban')}>
                  {record.autoUnban && record.autoUnbansAt ? <Time date={record.autoUnbansAt} /> : t('player.banMetadata.disabled')}
               </BanMetadata>
               <BanMetadata label={t('player.earliestAppealDate')}>
                  {record.earliestAppealDate ? <Time date={record.earliestAppealDate} /> : t('player.banMetadata.none')}
               </BanMetadata>
            </dl>
         ) : (
            <p className="text-muted-foreground text-sm">{t('player.banMetadata.legacy')}</p>
         )}
      </div>
   );
}

function BanMetadata({ label, children }: { label: string; children: ReactNode }) {
   return (
      <div className="min-w-0">
         <dt className="text-muted-foreground text-xs font-medium">{label}</dt>
         <dd className="mt-0.5 break-words">{children}</dd>
      </div>
   );
}

function buildProfileSections({
   player,
   history,
   scores,
   playerId,
   search,
   sanitizedBio,
   profileCustomization,
   renderScoreAction
}: {
   player: PlayerControllerGetPlayerResponse;
   history: PlayerProfilePageData['history'];
   scores: PlayerProfilePageData['scores'];
   playerId: string;
   search: PlayerProfileSearch;
   sanitizedBio: string;
   profileCustomization: PlayerProfileCustomizationView;
   renderScoreAction: (score: PlayerControllerGetPlayerScoresDataItem) => ReactNode;
}) {
   const { chartMetricIds, sectionOrder } = profileCustomization;
   const sections = {
      charts:
         !player.inactive && history && history.length > 0 && chartMetricIds.length > 0
            ? (showSeparator: boolean) => (
                 <div className="py-4">
                    {showSeparator && <Separator variant="gradient" className="mb-4" />}
                    <PlayerChartLazy stats={player.stats} history={history} enabledMetrics={chartMetricIds} />
                 </div>
              )
            : null,
      bio: (showSeparator: boolean) => (
         <PlayerBioSection bio={player.bio ?? ''} sanitizedBio={sanitizedBio} playerId={player.id} showSeparator={showSeparator} />
      ),
      pinnedScores:
         player.pinnedScores.length > 0
            ? (showSeparator: boolean) => <PlayerPinnedScoresSection pinnedScores={player.pinnedScores} showSeparator={showSeparator} />
            : null,
      scores: scores
         ? (showSeparator: boolean) => (
              <PlayerScoresSection
                 playerId={playerId}
                 playerName={player.name}
                 scores={scores}
                 search={search}
                 hasScores={player.stats.totalSubmittedPlays > 0}
                 showSeparator={showSeparator}
                 customization={profileCustomization}
                 renderScoreAction={renderScoreAction}
              />
           )
         : null
   };

   return sectionOrder.flatMap((id) => {
      const render = sections[id];
      return render ? [{ id, render }] : [];
   });
}

function PlayerScoresSection({
   playerId,
   playerName,
   scores,
   search,
   hasScores,
   showSeparator,
   customization,
   renderScoreAction
}: {
   playerId: string;
   playerName: string;
   scores: NonNullable<PlayerProfilePageData['scores']>;
   search: PlayerProfileSearch;
   hasScores: boolean;
   showSeparator: boolean;
   customization: PlayerProfileCustomizationView;
   renderScoreAction: (score: PlayerControllerGetPlayerScoresDataItem) => ReactNode;
}) {
   const t = useTranslations();
   const page = search.page ?? 1;
   const showSuggestions = ppv3Selected();
   const suggestions = showSuggestions ? search.suggestions : undefined;
   const buildLocation = (nextSearch?: Partial<PlayerProfileSearch>) => buildPlayerLocation(playerId, nextSearch);

   return (
      <div className={cn('pb-3', !showSeparator && 'pt-4')}>
         {showSeparator && <Separator variant="gradient" className="mb-4" />}
         {hasScores && (
            <div className="mb-4 flex justify-center">
               <PlayerScoresToolbar
                  search={{ sort: search.sort ?? 'top', page, search: search.search, suggestions }}
                  buildLocation={buildLocation}
                  parseSearch={(value) => playerSearchSchema.safeParse({ page: 1, ...value }).data ?? null}
                  customization={customization}
                  showSuggestions={showSuggestions}
               />
            </div>
         )}
         {hasScores && suggestions ? (
            <PlayerSuggestions
               playerId={playerId}
               playerName={playerName}
               list={suggestions}
               page={page}
               getLocation={(list, nextPage) => buildLocation({ suggestions: list, page: nextPage })}
            />
         ) : scores.data.length > 0 ? (
            <PlayerScoresList
               playerScores={scores.data}
               totalItems={scores.metadata.totalItems}
               pageSize={scores.metadata.itemsPerPage}
               currentPage={page}
               getPageLocation={(nextPage) => buildLocation({ ...search, page: nextPage })}
               renderScoreAction={renderScoreAction}
            />
         ) : (
            <div className="text-muted-foreground flex flex-col items-center gap-2 py-16">
               <FaTrophy className="size-8 opacity-20" />
               <p className="text-sm font-medium">{hasScores ? t('player.noScoresFound') : t('player.noScoresYet')}</p>
               <p className="text-xs opacity-60">{hasScores ? t('player.adjustSearch') : t('player.noScoresYetDesc')}</p>
            </div>
         )}
      </div>
   );
}

function buildPlayerLocation(playerId: string, search?: Partial<PlayerProfileSearch>) {
   const { sort = 'top', page = 1, ...rest } = search ?? {};
   return linkOptions({
      to: '/u/$playerId',
      params: { playerId },
      search: { sort: sort === 'top' ? undefined : sort, page: page > 1 ? page : undefined, ...rest }
   });
}

export function buildPlayerProfileHead(loaderData: PlayerProfilePageData | undefined) {
   if (!loaderData?.result.ok) return buildSeoHead({ title: 'Profile', imageAlt: 'Profile' });

   const player = loaderData.result.data;
   const { stats } = player;
   const globalRank = `${String.fromCodePoint(0x1f30d)} #${formatNumber(stats.rank)} Global`;
   const countryRank = `${getFlagEmoji(player.country)} #${formatNumber(stats.countryRank)} ${player.country.toUpperCase()}`;

   return buildSeoHead({
      title: `${player.name}'s Profile`,
      description: player.silenced
         ? 'Held for review'
         : [
              `${globalRank} / ${countryRank}`,
              `Performance Points: ${formatPP(stats.totalPP)}pp`,
              `Average Ranked Accuracy: ${formatAccuracy(stats.averageAccuracy)}`,
              `Replay Views: ${formatNumber(stats.totalReplayViews)}`
           ].join('\n'),
      path: `/u/${player.id}`,
      image: versionedImageUrl(player.avatar, player.avatarVersion),
      imageAlt: `${player.name}'s profile`,
      noindex: player.banned || player.silenced
   });
}

function getFlagEmoji(countryCode: string) {
   return countryCode.toLowerCase().replace(/[a-z]/g, (char) => String.fromCodePoint(char.charCodeAt(0) - 97 + 0x1f1e6));
}
