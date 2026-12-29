'use client';

import { getRouteApi } from '@tanstack/react-router';
import { useTranslations } from 'use-intl';

import { PlayerAvatar } from './player-avatar';
import { PlayerHoverCard } from './player-hover-card';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import { PlayerEventBadge } from '@/modules/player/events/player-event-badge';
import { buildPlayerSummary } from '@/modules/player/player-summary';
import { PlayerListLivePresenceIndicator } from '@/modules/player/profile/player-live-presence-indicator';
import { CountryImage } from '@/shared/components/country-image';
import { cn } from '@/shared/format/helpers';
import type { PlayerRoleSource } from '@/shared/format/styling';

const playerRoute = getRouteApi('/u/$playerId');

type PlayerLinkProps = {
   player: PlayerRoleSource;
   outLink?: boolean;
   className?: string;
   withPFP?: boolean;
   showLivePresence?: boolean;
   showHoverCard?: boolean;
   variant?: 'link' | 'inline';
   isInactive?: boolean;
};

export function PlayerLink({
   player,
   outLink,
   className,
   withPFP,
   showLivePresence,
   showHoverCard = true,
   variant = 'link',
   isInactive
}: PlayerLinkProps) {
   const t = useTranslations();
   const playerSummary = buildPlayerSummary(player);

   if (variant === 'inline') return <span className={cn(playerSummary.roleClassName, className)}>{player.name}</span>;

   const name = <span className={cn(playerSummary.roleClassName, 'ml-2 truncate', isInactive && 'opacity-50', className)}>{player.name}</span>;
   const linkClassName = 'group/link text-foreground flex min-w-0 flex-1 items-center overflow-hidden font-semibold';

   return (
      <div className="flex w-full min-w-0 items-center">
         {withPFP && (
            <span className="relative inline-flex shrink-0">
               <PlayerAvatar
                  src={player.avatar}
                  version={player.avatarVersion}
                  alt={player.name}
                  width={32}
                  height={32}
                  className={cn('shrink-0 rounded-full', isInactive && 'opacity-50 grayscale')}
               />
               {showLivePresence && <PlayerListLivePresenceIndicator playerId={player.id} className="absolute -bottom-0.5 left-[70%] z-10" />}
            </span>
         )}
         <div className={cn('flex min-w-0 flex-1 overflow-hidden', withPFP && 'ml-2')}>
            {outLink ? (
               <a className={linkClassName} target="_blank" href={playerSummary.steamHref ?? ''} rel="external noopener noreferrer">
                  <CountryImage country={player.country} className="shrink-0" />
                  {name}
               </a>
            ) : (
               <playerRoute.Link className={linkClassName} params={{ playerId: player.id }}>
                  <CountryImage country={player.country} className="shrink-0" />
                  {showHoverCard ? <PlayerHoverCard playerId={player.id}>{name}</PlayerHoverCard> : name}
               </playerRoute.Link>
            )}
         </div>
         <PlayerEventBadge playerId={player.id} iconOnly={withPFP} />
         {isInactive && (
            <Tooltip>
               <TooltipTrigger
                  render={
                     <span className="border-border/40 bg-muted/40 text-muted-foreground text-3xs ml-2 shrink-0 cursor-default rounded border px-1.5 py-0.5 font-medium" />
                  }
               >
                  {t('player.inactive')}
               </TooltipTrigger>
               <TooltipContent>
                  <p>{t('player.inactiveTooltip')}</p>
               </TooltipContent>
            </Tooltip>
         )}
      </div>
   );
}
