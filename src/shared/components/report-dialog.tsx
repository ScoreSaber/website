'use client';

import { useId, useState } from 'react';

import { useTranslations } from 'use-intl';

import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

import type { useActionMutation } from '@/hooks/use-action-mutation';
import { ConfirmDialog } from '@/shared/components/confirm-dialog';
import type { ActionResult } from '@/shared/result/action';

interface ReportDialogProps<TReason extends string> {
   open: boolean;
   title: string;
   description: string;
   reasons: { value: TReason; label: string }[];
   action: ReturnType<typeof useActionMutation>;
   onOpenChangeAction: (open: boolean) => void;
   onReportAction: (reason: TReason, details: string) => Promise<ActionResult>;
}

export function ReportDialog<TReason extends string>({
   open,
   title,
   description,
   reasons,
   action,
   onOpenChangeAction,
   onReportAction
}: ReportDialogProps<TReason>) {
   const t = useTranslations('player');
   const reasonId = useId();
   const detailsId = useId();
   const [reason, setReason] = useState(reasons[0].value);
   const [details, setDetails] = useState('');
   const [wasOpen, setWasOpen] = useState(open);
   const pending = action.isPending;

   if (open !== wasOpen) {
      setWasOpen(open);
      if (open) {
         setReason(reasons[0].value);
         setDetails('');
      }
   }

   return (
      <ConfirmDialog
         open={open}
         onOpenChangeAction={onOpenChangeAction}
         title={title}
         description={description}
         confirmLabel={t('submitReport')}
         pending={pending}
         variant="destructive"
         onConfirmAction={() =>
            action.run(
               () => onReportAction(reason, details.trim()),
               t('reportSubmitted'),
               t('failedToReport'),
               () => onOpenChangeAction(false)
            )
         }
      >
         <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
               <Label htmlFor={reasonId}>{t('reportReason')}</Label>
               <Select
                  value={reason}
                  items={reasons}
                  onValueChange={(value) => {
                     const nextReason = reasons.find((option) => option.value === value)?.value;
                     if (nextReason) setReason(nextReason);
                  }}
                  disabled={pending}
               >
                  <SelectTrigger id={reasonId}>
                     <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                     {reasons.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                           {option.label}
                        </SelectItem>
                     ))}
                  </SelectContent>
               </Select>
            </div>
            <div className="flex flex-col gap-1.5">
               <Label htmlFor={detailsId}>{t('reportDetails')}</Label>
               <Textarea
                  id={detailsId}
                  value={details}
                  onChange={(event) => setDetails(event.target.value)}
                  placeholder={t('reportDetailsPlaceholder')}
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
