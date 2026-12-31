import { PlayerListLivePresenceIndicator } from '@/modules/player/profile/player-live-presence-indicator';
import { PlayerAvatar } from '@/modules/player/shared/player-avatar';

export function LiveAvatar({
   player,
   size,
   linked = true
}: {
   player: { id: string; name: string; avatar: string; avatarVersion?: number };
   size: number;
   linked?: boolean;
}) {
   return (
      <span className="relative inline-flex h-fit shrink-0">
         <PlayerAvatar src={player.avatar} version={player.avatarVersion} alt={player.name} width={size} height={size} />
         <PlayerListLivePresenceIndicator playerId={player.id} linked={linked} className="absolute -bottom-0.5 left-[70%] z-10" />
      </span>
   );
}
