import { useState } from 'react';

import { getRouteApi, useRouter } from '@tanstack/react-router';
import { X } from 'lucide-react';
import { useFormatter, useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

import { PLAYER_EVENT_DISMISSED_COOKIE } from '@/modules/player/events/player-events';
import type { PlayerEventDetails } from '@/modules/player/events/player-events.server';
import { PlayerListLivePresenceIndicator } from '@/modules/player/profile/player-live-presence-indicator';
import type { CssVariables } from '@/modules/player/shared/css-variables';
import { PlayerAvatar } from '@/modules/player/shared/player-avatar';
import { WeeklyRankChange } from '@/modules/player/shared/weekly-rank-change';
import { CountryImage } from '@/shared/components/country-image';
import { useHorizontalScrollFade } from '@/shared/components/use-horizontal-scroll-fade';
import { cn, formatNumber, formatPP } from '@/shared/format/helpers';

const playerRoute = getRouteApi('/u/$playerId');

export function PlayerEventCard({ event, onRankings, className }: { event: PlayerEventDetails; onRankings?: boolean; className?: string }) {
   const t = useTranslations('playerEvent');
   const format = useFormatter();
   const router = useRouter();
   const [dismissed, setDismissed] = useState(false);
   const { scrollRef, fadeClassName } = useHorizontalScrollFade<HTMLUListElement>();
   const { account } = event;
   const { stats } = account;
   const goal = t('goal', { rank: event.goalRank });
   const progress = Math.min((stats.totalPP / event.goalPP) * 100, 100);
   const progressStyle: CssVariables = { '--event-progress': `${progress}%` };

   if (dismissed) return null;

   function dismiss() {
      document.cookie = `${PLAYER_EVENT_DISMISSED_COOKIE}${account.id}=1; Path=/; Max-Age=${60 * 60 * 24}; SameSite=Lax`;
      setDismissed(true);
      void router.invalidate();
   }

   return (
      <Card variant="settings" size="flush" className={className}>
         <div className="flex flex-col gap-3 p-4">
            <div className="flex items-start gap-3">
               <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-6 gap-y-2">
                  <h2 className="font-semibold">{event.title}</h2>
                  {onRankings && (
                     <div className="flex min-w-0 items-center gap-2 text-sm">
                        <span className="relative inline-flex shrink-0">
                           <PlayerAvatar src={account.avatar} version={account.avatarVersion} alt="" width={24} height={24} />
                           <PlayerListLivePresenceIndicator playerId={account.id} className="absolute -bottom-0.5 left-[70%] z-10" />
                        </span>
                        <playerRoute.Link params={{ playerId: account.id }} className="truncate font-medium hover:underline">
                           {account.name}
                        </playerRoute.Link>
                        <span className="text-muted-foreground tabular-nums">#{formatNumber(stats.rank)}</span>
                        <WeeklyRankChange change={stats.rankChange} />
                     </div>
                  )}
               </div>
               {onRankings && (
                  <Button variant="muted" size="icon-xs" className="cursor-pointer" aria-label={t('dismiss')} onClick={dismiss}>
                     <X data-icon />
                  </Button>
               )}
            </div>

            <div className="flex flex-col gap-1.5">
               <div className="flex justify-between gap-3 text-xs tabular-nums">
                  <span className="text-score-pp font-semibold">{formatPP(stats.totalPP)}pp</span>
                  <span className="text-muted-foreground">{goal}</span>
               </div>
               <div
                  role="progressbar"
                  aria-label={goal}
                  aria-valuenow={Math.round(progress)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="bg-secondary h-1.5 overflow-hidden rounded-full"
               >
                  <div className="bg-primary h-full w-(--event-progress) rounded-full" style={progressStyle} />
               </div>
            </div>

            <ul
               ref={scrollRef}
               className={cn('-mr-4 flex gap-1.5 overflow-x-auto pr-4 text-xs sm:mr-0 sm:flex-wrap sm:pr-0', fadeClassName)}
               aria-label={t('players')}
            >
               {event.members.map(({ name, playerId, country, rank }) => (
                  <li key={playerId} className="min-w-[38%] shrink-0 sm:min-w-0">
                     <playerRoute.Link
                        params={{ playerId }}
                        className="bg-secondary/40 hover:bg-secondary flex h-7 items-center justify-center gap-1.5 rounded-md border px-2 transition-colors"
                     >
                        {country && <CountryImage country={country} size={14} />}
                        <span className="font-medium">{name}</span>
                        {rank && <span className="text-muted-foreground tabular-nums">#{formatNumber(rank)}</span>}
                     </playerRoute.Link>
                  </li>
               ))}
            </ul>

            <p className="text-muted-foreground text-2xs">
               {t('disclaimer', { date: format.dateTime(new Date(event.endsAt), { day: 'numeric', month: 'long', timeZone: 'UTC' }) })}
            </p>
         </div>
      </Card>
   );
}
