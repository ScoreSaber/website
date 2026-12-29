import { FaUsers } from 'react-icons/fa';
import { useTranslations } from 'use-intl';

import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import { PLAYER_EVENTS } from '@/modules/player/events/player-events';

export function PlayerEventBadge({ playerId, iconOnly }: { playerId: string; iconOnly?: boolean }) {
   const t = useTranslations('playerEvent');
   const event = PLAYER_EVENTS.find(({ accountId }) => accountId === playerId);

   if (!event) return null;

   return (
      <Tooltip>
         <TooltipTrigger render={<Badge variant="secondary" size="xs" className="ml-2 cursor-help" aria-label={event.title} />}>
            <FaUsers aria-hidden />
            {!iconOnly && <span className="max-sm:hidden">{t('badge')}</span>}
         </TooltipTrigger>
         <TooltipContent className="max-w-60 text-center">
            <p className="font-medium">{event.title}</p>
            <p className="mt-1 opacity-75">{event.members.map((member) => member.name).join(', ')}</p>
         </TooltipContent>
      </Tooltip>
   );
}
