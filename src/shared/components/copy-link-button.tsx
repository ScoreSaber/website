'use client';

import type { ComponentProps } from 'react';

import { Check, Link2 } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import { CopyButton } from '@/shared/components/copy-button';
import { absoluteSiteUrl } from '@/shared/seo/metadata';

export function CopyLinkButton({ path, variant }: { path: string; variant: ComponentProps<typeof Button>['variant'] }) {
   const t = useTranslations('common');

   return (
      <CopyButton value={absoluteSiteUrl(path)} icon={<Link2 />} copiedIcon={<Check />} aria-label={t('copyLink')} errorMessage={t('copyFailed')}>
         {({ buttonProps, icon }) => (
            <Tooltip>
               <TooltipTrigger render={<Button {...buttonProps} variant={variant} size="icon-sm" pill className="cursor-pointer" />}>
                  {icon}
               </TooltipTrigger>
               <TooltipContent>{t('copyLink')}</TooltipContent>
            </Tooltip>
         )}
      </CopyButton>
   );
}
