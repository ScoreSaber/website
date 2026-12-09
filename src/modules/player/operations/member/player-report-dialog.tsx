'use client';

import { useId, useState } from 'react';

import { useTranslations } from 'use-intl';

import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

import type { useActionMutation } from '@/hooks/use-action-mutation';
import { reportPlayer, type PlayerReportReason } from '@/modules/player/actions/user/member';
import { ConfirmDialog } from '@/shared/components/confirm-dialog';

type ReportReasonLabelKey = 'inappropriateProfile' | 'impersonation' | 'harassment' | 'cheating' | 'other';
type ReportReason = { value: PlayerReportReason; labelKey: ReportReasonLabelKey };

const reportReasons: ReportReason[] = [
   { value: 'INAPPROPRIATE_PROFILE', labelKey: 'inappropriateProfile' },
   { value: 'IMPERSONATION', labelKey: 'impersonation' },
   { value: 'HARASSMENT', labelKey: 'harassment' },
   { value: 'CHEATING', labelKey: 'cheating' },
   { value: 'OTHER', labelKey: 'other' }
];

interface PlayerReportDialogProps {
   open: boolean;
   playerId: string;
   action: ReturnType<typeof useActionMutation>;
   onOpenChangeAction: (open: boolean) => void;
}

export function PlayerReportDialog({ open, playerId, action, onOpenChangeAction }: PlayerReportDialogProps) {
   const t = useTranslations();
   const reasonId = useId();
   const detailsId = useId();
   const [reason, setReason] = useState<PlayerReportReason>('INAPPROPRIATE_PROFILE');
   const [details, setDetails] = useState('');
   const [wasOpen, setWasOpen] = useState(open);
   const pending = action.isPending;
   const reportReasonItems = reportReasons.map((option) => ({
      value: option.value,
      label: t(`player.reportReasons.${option.labelKey}`)
   }));

   if (open !== wasOpen) {
      setWasOpen(open);
      if (open) {
         setReason('INAPPROPRIATE_PROFILE');
         setDetails('');
      }
   }

   function handleReport() {
      action.run(
         () => reportPlayer(playerId, reason, details.trim() || undefined),
         t('player.reportSubmitted'),
         t('player.failedToReport'),
         () => onOpenChangeAction(false)
      );
   }

   return (
      <ConfirmDialog
         open={open}
         onOpenChangeAction={onOpenChangeAction}
         title={t('player.reportProfile')}
         description={t('player.reportProfileDesc')}
         confirmLabel={t('player.submitReport')}
         pending={pending}
         variant="destructive"
         onConfirmAction={handleReport}
      >
         <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
               <Label htmlFor={reasonId}>{t('player.reportReason')}</Label>
               <Select
                  value={reason}
                  items={reportReasonItems}
                  onValueChange={(value) => {
                     const nextReason = reportReasons.find((option) => option.value === value)?.value;
                     if (nextReason) setReason(nextReason);
                  }}
                  disabled={pending}
               >
                  <SelectTrigger id={reasonId}>
                     <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                     {reportReasonItems.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                           {option.label}
                        </SelectItem>
                     ))}
                  </SelectContent>
               </Select>
            </div>
            <div className="flex flex-col gap-1.5">
               <Label htmlFor={detailsId}>{t('player.reportDetails')}</Label>
               <Textarea
                  id={detailsId}
                  value={details}
                  onChange={(event) => setDetails(event.target.value)}
                  placeholder={t('player.reportDetailsPlaceholder')}
                  maxLength={1000}
                  rows={4}
                  size="sm"
                  resize="none"
                  disabled={pending}
               />
            </div>
         </div>
      </ConfirmDialog>
   );
}
