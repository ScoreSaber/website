'use client';

import { useId } from 'react';

import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useTranslations } from 'use-intl';

import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

import { useAuth } from '@/modules/auth';
import { setHideReports } from '@/modules/social/actions';
import { useFeedStatus, useRefreshSocial } from '@/modules/social/queries';
import Permissions from '@/shared/permissions';
import { unwrapAction } from '@/shared/result/action';

export function HideReports() {
   const t = useTranslations('feed');
   const id = useId();
   const { user } = useAuth();
   const { data: status } = useFeedStatus();
   const refreshSocial = useRefreshSocial();
   const update = useMutation({
      mutationFn: async (hideReports: boolean) => unwrapAction(await setHideReports({ data: hideReports })),
      onSuccess: refreshSocial,
      onError: () => toast.error(t('failedToSave'))
   });
   const seesReports = Permissions.checkPermissionNumber(user?.permissions ?? 0, Permissions.groups.COMMENT_MODERATION);
   if (!status || !seesReports) return null;

   return (
      <div className="flex items-center gap-2 border-b px-4 py-3">
         <Checkbox
            id={id}
            checked={update.isPending ? update.variables : status.hideReports}
            disabled={update.isPending}
            onCheckedChange={(checked) => update.mutate(checked)}
         />
         <Label htmlFor={id}>{t('hideReports')}</Label>
      </div>
   );
}
