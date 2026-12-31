import { useTranslations } from 'use-intl';

import { TableCell, TableRow } from '@/components/ui/table';

import { PlayerCell } from '@/modules/admin/moderation-table';
import { PlayerName } from '@/modules/social/player-name';
import type { ModerationControllerGetEventsDataItem } from '@/shared/api/generated/ApiParams';
import { Time } from '@/shared/components/time';

export function ModerationEvent({ event }: { event: ModerationControllerGetEventsDataItem }) {
   const t = useTranslations('admin.log');
   const { action, player, actor, reason, details, createdAt } = event;

   return (
      <TableRow>
         <PlayerCell player={player} />
         <TableCell>{t(`actions.${action}`)}</TableCell>
         <TableCell className="whitespace-normal">
            {reason && <p className="max-w-md [overflow-wrap:anywhere]">{reason}</p>}
            {details && <p className="text-muted-foreground max-w-md text-xs [overflow-wrap:anywhere] whitespace-pre-wrap">{details}</p>}
         </TableCell>
         <TableCell variant="muted">{actor ? <PlayerName player={actor} className="font-normal" /> : t('automatic')}</TableCell>
         <TableCell variant="muted">
            <Time date={createdAt} short />
         </TableCell>
      </TableRow>
   );
}
