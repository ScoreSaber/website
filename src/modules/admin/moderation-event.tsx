import { useTranslations } from 'use-intl';

import { TableCell, TableRow } from '@/components/ui/table';

import { PlayerCell } from '@/modules/admin/moderation-table';
import { PlayerName } from '@/modules/social/player-name';
import type { ModerationControllerGetEventsDataItem, ModerationControllerGetRestrictedPlayersDataItem } from '@/shared/api/generated/ApiParams';
import { Time } from '@/shared/components/time';

interface ModerationEventProps {
   player: ModerationControllerGetRestrictedPlayersDataItem['player'];
   action: ModerationControllerGetEventsDataItem['action'];
   event: ModerationControllerGetEventsDataItem | null;
}

export function ModerationEvent({ player, action, event }: ModerationEventProps) {
   const t = useTranslations('admin.log');
   const automatic = event !== null && !event.imported;

   return (
      <TableRow>
         <PlayerCell player={player} />
         <TableCell>{t(`actions.${action}`)}</TableCell>
         <TableCell className="min-w-44 whitespace-normal">
            {event?.reason && <p className="max-w-md [overflow-wrap:anywhere]">{event.reason}</p>}
            {event?.details && <p className="text-muted-foreground max-w-md text-xs [overflow-wrap:anywhere] whitespace-pre-wrap">{event.details}</p>}
         </TableCell>
         <TableCell variant="muted">
            {event?.actor ? <PlayerName player={event.actor} className="max-w-36 font-normal" /> : t(automatic ? 'automatic' : 'unknown')}
         </TableCell>
         <TableCell variant="muted">{event ? <Time date={event.createdAt} short /> : t('unknown')}</TableCell>
      </TableRow>
   );
}
