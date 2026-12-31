'use client';

import { getRouteApi } from '@tanstack/react-router';

import { buildPlayerSummary } from '@/modules/player/player-summary';
import { PlayerHoverCard } from '@/modules/player/shared/player-hover-card';
import { cn } from '@/shared/format/helpers';
import type { PlayerRoleSource } from '@/shared/format/styling';

const playerRoute = getRouteApi('/u/$playerId');

export function PlayerName({ player, className }: { player: PlayerRoleSource; className?: string }) {
   return (
      <playerRoute.Link
         params={{ playerId: player.id }}
         className={cn('text-foreground relative z-10 inline-flex max-w-full font-semibold', className)}
      >
         <PlayerHoverCard playerId={player.id}>
            <span className={cn('truncate', buildPlayerSummary(player).roleClassName)}>{player.name}</span>
         </PlayerHoverCard>
      </playerRoute.Link>
   );
}
