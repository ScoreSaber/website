'use client';

import { ExternalLink } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';

import { CHRISTMAS_THEME_ENABLED } from '@/shell/christmas';
import { LanguageSwitcher } from '@/shell/sidebar/language-switcher';
import { SidebarSnowToggle } from '@/shell/sidebar/sidebar-snow-toggle';
import { SidebarThemeSelector } from '@/shell/sidebar/sidebar-theme-selector';

type SidebarAppSettingsProps = {
   isLanguageOpen: boolean;
   onLanguageOpenChangeAction: (open: boolean) => void;
};

export function SidebarAppSettings({ isLanguageOpen, onLanguageOpenChangeAction }: SidebarAppSettingsProps) {
   const tCommon = useTranslations();

   return (
      <div className="flex flex-col gap-3">
         <SidebarThemeSelector />
         {CHRISTMAS_THEME_ENABLED && <SidebarSnowToggle />}
         <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
               <p className="text-foreground text-xs font-medium">{tCommon('common.language')}</p>
               <Button
                  render={<a href="https://crowdin.com/project/scoresaber-website" target="_blank" rel="noreferrer" />}
                  nativeButton={false}
                  variant="muted"
                  size="xs"
                  aria-label={tCommon('sidebar.helpTranslateAria')}
                  className="cursor-pointer"
               >
                  <span className="text-2xs">{tCommon('sidebar.helpTranslate')}</span>
                  <ExternalLink className="size-3" aria-hidden="true" />
               </Button>
            </div>
            <LanguageSwitcher open={isLanguageOpen} onOpenChangeAction={onLanguageOpenChangeAction} />
         </div>
      </div>
   );
}
