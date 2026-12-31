'use client';

import { Link, useRouterState } from '@tanstack/react-router';
import { useTranslations } from 'use-intl';

import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { getAdminTabs } from '@/modules/admin/admin-tabs';
import { PageError } from '@/shared/components/error/page-error';

export function AdminShell({ permissions, children }: { permissions: number; children: React.ReactNode }) {
   const t = useTranslations('admin');
   const pathname = useRouterState({ select: (state) => state.location.pathname });
   const tabs = getAdminTabs(permissions);
   const activeTab = tabs.find((tab) => pathname.startsWith(tab.to));
   if (!activeTab) return <PageError status={403} />;

   return (
      <div className="relative flex-1 overflow-hidden">
         <div className="app-container relative z-10 p-4 md:p-8">
            <div className="flex max-w-6xl flex-col gap-4">
               <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{t('title')}</h1>
               <Tabs value={activeTab.key}>
                  <TabsList variant="segmented">
                     {tabs.map(({ key, to, icon: Icon }) => (
                        <TabsTrigger key={key} value={key} nativeButton={false} render={<Link to={to} resetScroll={false} />}>
                           <Icon />
                           {t(`${key}.title`)}
                        </TabsTrigger>
                     ))}
                  </TabsList>
               </Tabs>
               <div className="min-w-0 border-t pt-4">{children}</div>
            </div>
         </div>
      </div>
   );
}
