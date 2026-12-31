'use client';

import { Check } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { TableCell, TableRow } from '@/components/ui/table';

import { useActionMutation } from '@/hooks/use-action-mutation';
import { resolvePlayerReports } from '@/modules/admin/actions/moderation';
import { PlayerCell, ReportsCell } from '@/modules/admin/moderation-table';
import { playerReportReasonKeys } from '@/modules/player/operations/member/player-report-dialog';
import { PlayerName } from '@/modules/social/player-name';
import { useRefreshSocial } from '@/modules/social/queries';
import type { ModerationControllerGetPlayerReportsDataItem } from '@/shared/api/generated/ApiParams';
import { Time } from '@/shared/components/time';

export function PlayerReport({ item, handled }: { item: ModerationControllerGetPlayerReportsDataItem; handled: boolean }) {
   const t = useTranslations();
   const refreshSocial = useRefreshSocial();
   const action = useActionMutation();
   const { player, handledBy, reports } = item;

   return (
      <TableRow>
         <PlayerCell player={player} />
         <ReportsCell
            reports={reports.map((report) => ({
               ...report,
               reason: t(`player.reportReasons.${playerReportReasonKeys[report.reason]}`)
            }))}
         />
         <TableCell variant="muted">
            <Time date={reports[0].createdAt} short />
         </TableCell>
         {handled ? (
            <TableCell variant="muted">{handledBy && <PlayerName player={handledBy} className="max-w-36 font-normal" />}</TableCell>
         ) : (
            <TableCell className="w-0">
               <Button
                  size="sm"
                  variant="ghost"
                  className="-my-1"
                  disabled={action.isPending}
                  onClick={() =>
                     action.run(
                        () => resolvePlayerReports({ data: player.id }),
                        t('admin.moderation.reportsClosed'),
                        t('admin.moderation.failedToClose'),
                        () => void refreshSocial()
                     )
                  }
               >
                  <Check />
                  {t('admin.reports.markHandled')}
               </Button>
            </TableCell>
         )}
      </TableRow>
   );
}
