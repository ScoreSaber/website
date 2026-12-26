'use client';

import { useState, type ReactNode } from 'react';

import { getRouteApi } from '@tanstack/react-router';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';
import type { IconType } from 'react-icons';
import {
   FaBan,
   FaBullseye,
   FaCalendarAlt,
   FaExternalLinkAlt,
   FaEye,
   FaGamepad,
   FaGlobe,
   FaHashtag,
   FaMoon,
   FaShieldAlt,
   FaStar,
   FaTrophy,
   FaHourglassHalf
} from 'react-icons/fa';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import { useAuth } from '@/modules/auth';
import { useDenyahMode } from '@/modules/player/denyah/denyah-mode-context';
import { Runaway } from '@/modules/player/denyah/runaway';
import { PlayerFollowButton } from '@/modules/player/operations/member/player-follow-button';
import { buildPlayerSummary } from '@/modules/player/player-summary';
import { PlayerAliases } from '@/modules/player/profile/player-aliases';
import { PlayerBadges } from '@/modules/player/profile/player-badges';
import { PlayerLivePresenceIndicator } from '@/modules/player/profile/player-live-presence-indicator';
import type { PlayerProfileCustomizationView } from '@/modules/player/profile/player-profile-customization';
import type { PlayerProfileStatId } from '@/modules/player/profile/player-profile-layout';
import { PlayerRelationships } from '@/modules/player/profile/player-relationships';
import { PlayerAvatar } from '@/modules/player/shared/player-avatar';
import { PlayerLink } from '@/modules/player/shared/player-link';
import { WeeklyRankChange } from '@/modules/player/shared/weekly-rank-change';
import { SlicedProfileLink } from '@/modules/sliced/sliced-profile-link';
import type { PlayerAliasControllerGetAliasesItem, PlayerControllerGetPlayerResponse } from '@/shared/api/generated/ApiParams';
import { CountryImage } from '@/shared/components/country-image';
import { DeviceDisplay } from '@/shared/components/device-display';
import { Stat } from '@/shared/components/stat';
import { Time } from '@/shared/components/time';
import { parseCountryRegionParam } from '@/shared/country-region';
import { cn, formatAccuracy, formatNumber, formatPP, rankToPage } from '@/shared/format/helpers';
import { normalizePlayerRoleText } from '@/shared/format/styling';
import Permissions from '@/shared/permissions';

const rankingsRoute = getRouteApi('/rankings');

interface ProfileStatItem {
   id: PlayerProfileStatId;
   icon: IconType;
   label: string;
   value: ReactNode;
   primary?: boolean;
   tooltip?: string;
}

export function PlayerProfileHeader({
   player,
   aliases,
   actions,
   customization,
   children
}: {
   player: PlayerControllerGetPlayerResponse;
   aliases: PlayerAliasControllerGetAliasesItem[];
   actions: ReactNode;
   customization: PlayerProfileCustomizationView;
   children: ReactNode;
}) {
   const t = useTranslations();
   const { user } = useAuth();
   const denyahMode = useDenyahMode();
   const [statsExpanded, setStatsExpanded] = useState(false);
   const { stats } = player;
   const playerSummary = buildPlayerSummary(player, 'text');
   const moderated = player.banned || player.silenced;
   const restricted = moderated && !Permissions.checkPermissionNumber(user?.permissions ?? 0, Permissions.security.ADMIN);
   const hasCustomAccent = customization.accentColor !== null;
   const accentTextClass = hasCustomAccent ? 'text-profile-accent' : 'text-primary-foreground dark:text-primary';
   const accentSubtleTextClass = hasCustomAccent ? 'text-profile-accent/70' : 'text-primary-foreground/70 dark:text-primary/70';
   const hidesSupporterNameColor =
      !customization.supporterNameColorEnabled && !Permissions.checkPermissionNumber(player.permissions, Permissions.groups.ALL_STAFF);

   const statItems: (ProfileStatItem | false)[] = [
      { id: 'rankedPlays', icon: FaTrophy, label: t('player.rankedPlays'), value: formatNumber(stats.totalPlayedRankedLeaderboards), primary: true },
      { id: 'rankedScore', icon: FaStar, label: t('player.rankedScore'), value: formatNumber(Number(stats.totalRankedScore)), primary: true },
      { id: 'rankedAcc', icon: FaBullseye, label: t('player.rankedAcc'), value: formatAccuracy(stats.averageAccuracy), primary: true },
      stats.plusOnePP != null && {
         id: 'plusOnePP',
         icon: FaStar,
         label: t('player.plusOnePP'),
         value: `${formatPP(stats.plusOnePP)}pp`,
         primary: true,
         tooltip: t('player.plusOnePPHint')
      },
      { id: 'totalPlays', icon: FaGamepad, label: t('common.totalPlays'), value: formatNumber(stats.totalPlayedLeaderboards) },
      { id: 'totalScore', icon: FaHashtag, label: t('player.totalScore'), value: formatNumber(Number(stats.totalScore)) },
      { id: 'joined', icon: FaCalendarAlt, label: t('player.joined'), value: <Time date={player.createdAt} dateOnly /> },
      { id: 'replayViews', icon: FaEye, label: t('player.replayViews'), value: formatNumber(stats.totalReplayViews) },
      playerSummary.hasSpecialRole && {
         id: 'role',
         icon: FaShieldAlt,
         label: t('player.role'),
         value: player.role ? normalizePlayerRoleText(player.role) : playerSummary.roleTitle
      }
   ];
   const orderedStats = customization.statOrder
      .map((id) => statItems.find((item) => item && item.id === id))
      .filter((item) => item !== undefined && item !== false);
   const shownStats = orderedStats.filter((item) => customization.enabledStatIds.includes(item.id));
   const hasHiddenStats = shownStats.length < orderedStats.length;
   const ExpandIcon = shownStats.length > 0 ? (statsExpanded ? ChevronLeft : ChevronRight) : statsExpanded ? ChevronUp : ChevronDown;

   return (
      <div className="relative z-10">
         <div className="relative flex items-start">
            <div className="flex min-w-0 flex-1 flex-col items-center gap-3 sm:flex-row sm:items-start sm:gap-5">
               <div className="flex shrink-0 flex-col items-center gap-2">
                  <div className="relative">
                     <PlayerAvatar
                        className={cn(
                           'size-24 rounded-full shadow-lg ring-2',
                           player.banned
                              ? 'ring-destructive/40 grayscale'
                              : player.silenced
                                ? 'ring-status-warning/40 grayscale'
                                : player.inactive && 'opacity-60 grayscale'
                        )}
                        width={96}
                        height={96}
                        alt={player.name}
                        src={player.avatar}
                        version={player.avatarVersion}
                        priority
                     />
                     {player.banned && (
                        <div className="bg-destructive/20 absolute inset-0 flex items-center justify-center rounded-full">
                           <FaBan className="text-destructive/70 size-10" />
                        </div>
                     )}
                     <PlayerLivePresenceIndicator playerId={player.id} className="absolute bottom-1.5 left-[72%] z-10" />
                  </div>
                  <Runaway enabled={denyahMode} className="hidden sm:block">
                     <PlayerFollowButton playerId={player.id} />
                  </Runaway>
                  {!restricted && <PlayerRelationships player={player} />}
               </div>

               <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5 sm:items-start">
                  <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                     <div className="flex min-w-0 items-center gap-1.5">
                        <CountryImage country={player.country} size={18} />
                        <h1 className="min-w-0">
                           <PlayerLink
                              player={player}
                              variant="inline"
                              className={cn(
                                 'truncate text-xl font-bold',
                                 hidesSupporterNameColor && (hasCustomAccent ? 'text-profile-accent' : 'text-foreground')
                              )}
                           />
                        </h1>
                        {playerSummary.steamHref && (
                           <a
                              href={playerSummary.steamHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={t('player.viewSteamProfile')}
                              className="text-muted-foreground hover:text-primary shrink-0 transition-colors"
                           >
                              <FaExternalLinkAlt className="size-2.5" aria-hidden="true" />
                           </a>
                        )}
                        <PlayerAliases aliases={aliases} playerId={player.id} />
                     </div>

                     {!moderated && <SlicedProfileLink player={player} />}

                     {!restricted && (
                        <StatusBadge
                           tooltip={t('common.performancePoints')}
                           className={cn(
                              'rounded-full border px-2.5 py-0.5 text-sm font-semibold tabular-nums',
                              hasCustomAccent
                                 ? 'border-profile-accent/45 bg-profile-accent/13 text-profile-accent'
                                 : 'border-primary/25 bg-primary/15 text-primary-foreground dark:text-primary'
                           )}
                        >
                           {formatPP(stats.totalPP)}
                           <span className={cn('text-3xs font-medium uppercase', accentSubtleTextClass)}>{denyahMode ? 'pee pee' : 'pp'}</span>
                        </StatusBadge>
                     )}

                     {player.inactive && !restricted && (
                        <StatusBadge
                           tooltip={t('player.inactiveTooltip')}
                           className="border-border/40 bg-muted/40 text-muted-foreground rounded-md border px-2 py-0.5 text-xs font-medium"
                        >
                           <FaMoon className="size-2.5" />
                           {t('player.inactive')}
                        </StatusBadge>
                     )}

                     {player.banned && (
                        <StatusBadge tooltip={t('player.bannedTooltip')} className={moderationBadgeClass}>
                           <FaBan className="size-2.5" />
                           {t('player.banned')}
                        </StatusBadge>
                     )}

                     {player.silenced && (
                        <StatusBadge
                           tooltip={t('player.heldForReviewTooltip')}
                           className="border-status-warning/30 bg-status-warning/15 text-status-warning rounded-md border px-2 py-0.5 text-xs font-semibold"
                        >
                           <FaHourglassHalf className="size-2.5" />
                           {t('player.heldForReview')}
                        </StatusBadge>
                     )}
                  </div>

                  {!player.inactive && !restricted && (
                     <div className="flex flex-wrap items-stretch justify-center gap-2 sm:justify-start">
                        {[
                           {
                              page: rankToPage(stats.rank, 50),
                              countries: undefined,
                              icon: <FaGlobe className="text-muted-foreground size-3" />,
                              value: stats.rank,
                              change: stats.rankChange,
                              label: t('player.global')
                           },
                           {
                              page: rankToPage(stats.countryRank, 50),
                              countries: parseCountryRegionParam(player.country),
                              icon: <CountryImage country={player.country} size={16} />,
                              value: stats.countryRank,
                              change: null,
                              label: t('player.countryRank')
                           }
                        ].map(({ page, countries, icon, value, change, label }) => (
                           <rankingsRoute.Link
                              key={label}
                              search={{ page, countries, highlight: player.id, includeInactive: 'false' }}
                              className={cn(
                                 'inline-flex items-center gap-2 rounded-md border-l-2 px-2.5 py-1 transition-colors',
                                 hasCustomAccent
                                    ? 'border-profile-accent/65 bg-profile-accent/9 hover:bg-profile-accent/16'
                                    : 'border-primary/60 bg-primary/5 hover:bg-primary/10'
                              )}
                           >
                              {icon}
                              <div>
                                 <div className="flex items-center gap-1">
                                    <div className={cn(accentTextClass, 'text-sm font-bold tabular-nums')}>#{formatNumber(value)}</div>
                                    <WeeklyRankChange change={change} />
                                 </div>
                                 <div className="text-muted-foreground text-4xs tracking-wider uppercase">{label}</div>
                              </div>
                           </rankingsRoute.Link>
                        ))}
                        {stats.device?.hmd &&
                           (denyahMode ? (
                              <div className="flex flex-col items-center gap-0.5">
                                 <Tooltip>
                                    <TooltipTrigger
                                       render={
                                          <span
                                             className="flex cursor-help items-center justify-center text-2xl leading-none"
                                             role="img"
                                             aria-label={stats.device.hmd}
                                          />
                                       }
                                    >
                                       🚽
                                    </TooltipTrigger>
                                    <TooltipContent side="top">{stats.device.hmd}</TooltipContent>
                                 </Tooltip>
                                 <DeviceDisplay
                                    controllerLeft={stats.device.controllerLeft}
                                    controllerRight={stats.device.controllerRight}
                                    variant="stacked"
                                    size="md"
                                 />
                              </div>
                           ) : (
                              <DeviceDisplay
                                 hmd={stats.device.hmd}
                                 controllerLeft={stats.device.controllerLeft}
                                 controllerRight={stats.device.controllerRight}
                                 variant="stacked"
                                 size="md"
                              />
                           ))}
                     </div>
                  )}

                  {!restricted && (
                     <>
                        <ProfileStatsRow
                           items={statsExpanded ? orderedStats : shownStats}
                           accentTextClass={accentTextClass}
                           accentSubtleTextClass={accentSubtleTextClass}
                        >
                           {hasHiddenStats && (
                              <Runaway enabled={denyahMode}>
                                 <Button
                                    type="button"
                                    variant="bare"
                                    size="icon-xs"
                                    aria-expanded={statsExpanded}
                                    aria-label={t('player.customization.layout.statsTitle')}
                                    onClick={() => setStatsExpanded((expanded) => !expanded)}
                                 >
                                    <ExpandIcon data-icon />
                                 </Button>
                              </Runaway>
                           )}
                        </ProfileStatsRow>
                        <PlayerBadges badges={player.badges} badgeOrder={customization.badgeOrder} badgeComments={customization.badgeComments} />
                     </>
                  )}
               </div>
            </div>

            <div className="absolute top-4 right-4 flex flex-col items-end gap-1.5 sm:relative sm:top-auto sm:right-auto sm:ml-3 sm:shrink-0">
               <div className="sm:hidden">
                  <PlayerFollowButton playerId={player.id} compact />
               </div>
               <Runaway enabled={denyahMode}>{actions}</Runaway>
            </div>
         </div>

         {children}
      </div>
   );
}

const moderationBadgeClass = 'border-destructive/30 bg-destructive/15 text-destructive rounded-md border px-2 py-0.5 text-xs font-semibold';

function ProfileStatsRow({
   items,
   accentTextClass,
   accentSubtleTextClass,
   children
}: {
   items: ProfileStatItem[];
   accentTextClass: string;
   accentSubtleTextClass: string;
   children: ReactNode;
}) {
   const [openTooltipId, setOpenTooltipId] = useState<PlayerProfileStatId | null>(null);

   if (items.length === 0 && !children) return null;

   return (
      <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5 sm:justify-start">
         {items.map((item) => {
            const Icon = item.icon;
            const labelClassName = cn(item.primary && accentSubtleTextClass, item.tooltip && 'cursor-help');
            const valueClassName = cn('tabular-nums', item.primary && accentTextClass);

            if (!item.tooltip) {
               return (
                  <Stat key={item.id} icon={item.icon} label={item.label} labelClassName={labelClassName} valueClassName={valueClassName}>
                     {item.value}
                  </Stat>
               );
            }

            return (
               <Tooltip
                  key={item.id}
                  open={openTooltipId === item.id}
                  onOpenChange={(open) => setOpenTooltipId((current) => (open ? item.id : current === item.id ? null : current))}
               >
                  <TooltipTrigger
                     render={
                        <button
                           type="button"
                           className="bg-secondary/35 text-muted-foreground focus-visible:ring-ring inline-flex cursor-help items-center gap-2 rounded-md border px-2.5 py-1 text-left text-xs focus-visible:ring-2 focus-visible:outline-none"
                           onClick={() => setOpenTooltipId((current) => (current === item.id ? null : item.id))}
                        />
                     }
                  >
                     <Icon className="size-3 shrink-0" />
                     <span className={cn('select-none', labelClassName)}>{item.label}</span>
                     <span className={cn('text-foreground font-semibold', valueClassName)}>{item.value}</span>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" sideOffset={4} className="max-w-64 text-center">
                     <p>{item.tooltip}</p>
                  </TooltipContent>
               </Tooltip>
            );
         })}
         {children}
      </div>
   );
}

function StatusBadge({ tooltip, className, children }: { tooltip: string; className: string; children: ReactNode }) {
   return (
      <Tooltip>
         <TooltipTrigger render={<span className={cn('inline-flex cursor-help items-center gap-1', className)} />}>{children}</TooltipTrigger>
         <TooltipContent>
            <p>{tooltip}</p>
         </TooltipContent>
      </Tooltip>
   );
}
