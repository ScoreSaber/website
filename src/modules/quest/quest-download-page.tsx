import { getRouteApi } from '@tanstack/react-router';
import { Download, ExternalLink, Globe } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

import type { QuestRelease } from '@/modules/quest/lib/releases';
import { Icons } from '@/shared/components/icons';
import { Time } from '@/shared/components/time';

const downloadRoute = getRouteApi('/quest/download');
const pairRoute = getRouteApi('/quest_/pair');
const privacyRoute = getRouteApi('/legal/privacy');

const installers = [
   { name: 'Encore', href: 'https://encore.scoresaber.com/', icon: <img src="/images/encore.svg" alt="" className="size-5" /> },
   { name: 'ModsBeforeFriday', href: 'https://mbf.bsquest.xyz/', icon: <Globe className="text-muted-foreground size-5" aria-hidden /> }
];

export function QuestDownloadPage({ release }: { release: QuestRelease | null }) {
   const t = useTranslations('quest');

   return (
      <section className="border-border/70 bg-card/90 flex w-full max-w-xl flex-col gap-6 rounded-lg border p-5 shadow-sm backdrop-blur sm:p-6">
         <header className="flex flex-col items-center gap-3 text-center">
            <span className="border-border/60 bg-primary/10 text-primary flex size-12 items-center justify-center rounded-full border">
               <Icons.meta className="size-6" aria-hidden />
            </span>
            <h1 className="text-2xl font-semibold text-balance">{t('title')}</h1>
            {release ? (
               <div className="text-muted-foreground flex items-center gap-2 text-sm">
                  <a href={release.htmlUrl} target="_blank" rel="noreferrer" className="hover:text-primary transition-colors">
                     v{release.version}
                  </a>
                  <span aria-hidden>·</span>
                  <Time date={release.publishedAt} />
               </div>
            ) : null}
         </header>

         {release?.downloads.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
               {release.downloads.map(({ gameVersion }) => (
                  <Button
                     key={gameVersion}
                     size="lg"
                     nativeButton={false}
                     className="cursor-pointer"
                     render={<downloadRoute.Link search={{ game: gameVersion }} reloadDocument preload={false} />}
                  >
                     <Download data-icon="inline-start" />
                     {t('download.action', { version: gameVersion })}
                  </Button>
               ))}
            </div>
         ) : (
            <Alert variant="destructive">
               <AlertTitle>{t('error.releasesUnavailableTitle')}</AlertTitle>
               <AlertDescription>{t('error.releasesUnavailableDescription')}</AlertDescription>
            </Alert>
         )}

         <div className="flex flex-col gap-3">
            <h2 className="text-muted-foreground text-center text-sm">{t('install.title')}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
               {installers.map((installer) => (
                  <Button
                     key={installer.name}
                     size="lg"
                     variant="outline"
                     nativeButton={false}
                     className="cursor-pointer"
                     render={<a href={installer.href} target="_blank" rel="noreferrer" />}
                  >
                     {installer.icon}
                     {installer.name}
                     <ExternalLink data-icon="inline-end" className="text-muted-foreground size-3.5" />
                  </Button>
               ))}
            </div>
         </div>

         <footer className="text-muted-foreground flex flex-col gap-2 border-t pt-5 text-center text-sm">
            <p>
               {t.rich('signIn', {
                  link: (chunks) => <pairRoute.Link className="text-primary font-medium hover:underline">{chunks}</pairRoute.Link>
               })}
            </p>
            <p className="text-xs">
               {t.rich('download.privacyNotice', {
                  link: (chunks) => <privacyRoute.Link className="hover:text-foreground underline underline-offset-2">{chunks}</privacyRoute.Link>
               })}
            </p>
         </footer>
      </section>
   );
}
