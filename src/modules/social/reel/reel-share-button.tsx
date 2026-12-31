'use client';

import { Result } from 'better-result';
import { Share } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';

import { absoluteSiteUrl } from '@/shared/seo/metadata';

export function ReelShareButton({ path }: { path: string }) {
   const t = useTranslations('common');

   async function share() {
      const url = absoluteSiteUrl(path);
      if (navigator.canShare?.({ url })) {
         await Result.tryPromise(() => navigator.share({ url }));
         return;
      }
      const copied = await Result.tryPromise(() => navigator.clipboard.writeText(url));
      if (copied.isOk()) toast.success(t('linkCopied'));
      else toast.error(t('copyFailed'));
   }

   return (
      <Button type="button" variant="reel" size="reel" aria-label={t('share')} onClick={share}>
         <Share />
      </Button>
   );
}
