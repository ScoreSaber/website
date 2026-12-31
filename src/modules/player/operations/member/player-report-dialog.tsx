'use client';

import { useTranslations, type Messages } from 'use-intl';

import type { useActionMutation } from '@/hooks/use-action-mutation';
import { reportPlayer, type PlayerReportReason } from '@/modules/player/actions/user/member';
import { ReportDialog } from '@/shared/components/report-dialog';

export const playerReportReasonKeys = {
   INAPPROPRIATE_PROFILE: 'inappropriateProfile',
   IMPERSONATION: 'impersonation',
   HARASSMENT: 'harassment',
   CHEATING: 'cheating',
   OTHER: 'other'
} satisfies Record<PlayerReportReason, keyof Messages['player']['reportReasons']>;
const reportReasons: PlayerReportReason[] = ['INAPPROPRIATE_PROFILE', 'IMPERSONATION', 'HARASSMENT', 'CHEATING', 'OTHER'];

interface PlayerReportDialogProps {
   open: boolean;
   playerId: string;
   action: ReturnType<typeof useActionMutation>;
   onOpenChangeAction: (open: boolean) => void;
}

export function PlayerReportDialog({ playerId, ...props }: PlayerReportDialogProps) {
   const t = useTranslations('player');

   return (
      <ReportDialog
         {...props}
         title={t('reportProfile')}
         description={t('reportProfileDesc')}
         reasons={reportReasons.map((value) => ({ value, label: t(`reportReasons.${playerReportReasonKeys[value]}`) }))}
         onReportAction={(reason, details) => reportPlayer(playerId, reason, details || undefined)}
      />
   );
}
