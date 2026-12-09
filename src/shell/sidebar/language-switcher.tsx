'use client';

import { useTransition } from 'react';

import { useRouter } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { Languages } from 'lucide-react';
import { useLocale } from 'use-intl';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

import { localeNames } from '@/i18n/config';
import { setLocale } from '@/shared/i18n/actions/public';
import { useSidebar } from '@/shell/sidebar-provider';

export function LanguageSwitcher({ open, onOpenChangeAction }: { open: boolean; onOpenChangeAction: (open: boolean) => void }) {
   const locale = useLocale();
   const router = useRouter();
   const { visibleLocales } = useSidebar();
   const setLocaleAction = useServerFn(setLocale);
   const [pending, startTransition] = useTransition();

   function handleChange(value: string | null) {
      if (!value) return;
      startTransition(async () => {
         await setLocaleAction({ data: value });
         await router.invalidate();
      });
   }

   return (
      <Select items={localeNames} value={locale} onValueChange={handleChange} disabled={pending} open={open} onOpenChange={onOpenChangeAction}>
         <SelectTrigger variant="nav" size="compact" className="w-full *:data-[slot=select-value]:flex-1">
            <Languages className="size-4 shrink-0 text-current" />
            <SelectValue />
         </SelectTrigger>
         <SelectContent className="min-w-34">
            {visibleLocales.map((loc) => (
               <SelectItem key={loc} value={loc} className="cursor-pointer">
                  {localeNames[loc]}
               </SelectItem>
            ))}
         </SelectContent>
      </Select>
   );
}
