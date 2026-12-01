'use client';

import { useTranslations } from 'use-intl';

import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { setSnowEnabled, useSnowEnabled } from '@/shell/snow/snow-preference';

export function SidebarSnowToggle() {
   const enabled = useSnowEnabled();
   const tSidebar = useTranslations('sidebar');

   return (
      <div className="flex flex-col gap-1.5">
         <p className="text-foreground text-xs font-medium">{tSidebar('snow')}</p>
         <Tabs value={enabled ? 'on' : 'off'} onValueChange={(value) => setSnowEnabled(value === 'on')} className="gap-0">
            <TabsList variant="compact-pill">
               <TabsTrigger value="on" className="px-0">
                  {tSidebar('snowOn')}
               </TabsTrigger>
               <TabsTrigger value="off" className="px-0">
                  {tSidebar('snowOff')}
               </TabsTrigger>
            </TabsList>
         </Tabs>
      </div>
   );
}
