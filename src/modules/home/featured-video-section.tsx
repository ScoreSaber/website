import { ExternalLink, Play } from 'lucide-react';
import { useTranslations } from 'use-intl';

import type { HomeRankedBatchVideo } from './actions/news';
import { HOME_NEWS_YOUTUBE_HANDLE } from './home-constants';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

import { PPV3_VIDEO, PPV3_VIDEO_ENABLED } from '@/modules/ppv3/video';

export function FeaturedVideoSection({ batch }: { batch: HomeRankedBatchVideo | null }) {
   const t = useTranslations();
   const video = PPV3_VIDEO_ENABLED
      ? {
           ...PPV3_VIDEO,
           title: t('ppv3.videoTitle'),
           actionHref: PPV3_VIDEO.href,
           actionLabel: t('home.rankedBatch.watchAction')
        }
      : {
           href: batch?.href ?? `https://youtube.com/${HOME_NEWS_YOUTUBE_HANDLE}`,
           imageUrl: batch?.imageUrl,
           eyebrow: t('home.rankedBatch.eyebrow'),
           title: batch?.title ?? t('home.rankedBatch.title'),
           description: t('home.rankedBatch.description'),
           actionHref: batch?.reweightsHref,
           actionLabel: t('home.rankedBatch.reweightsAction')
        };

   return (
      <Card variant="settings" size="flush" className="overflow-hidden md:flex-row">
         <a
            href={video.href}
            target="_blank"
            rel="noreferrer"
            aria-label={t('home.rankedBatch.watchAction')}
            className="relative aspect-video shrink-0 overflow-hidden md:aspect-auto md:min-h-44 md:w-[22rem] lg:w-[24rem]"
         >
            {video.imageUrl && <img src={video.imageUrl} alt="" className="absolute inset-0 size-full object-cover object-center" />}
            <div className="bg-background/20 absolute inset-0" />
            <div className="absolute inset-0 flex items-center justify-center">
               <div className="bg-primary text-primary-foreground shadow-primary/30 flex size-14 items-center justify-center rounded-full shadow-lg">
                  <Play className="ml-0.5 size-6 fill-current" aria-hidden />
               </div>
            </div>
         </a>

         <div className="flex flex-1 flex-col justify-center gap-3 p-5 sm:p-7">
            {video.eyebrow && <div className="text-muted-foreground text-xs font-semibold tracking-widest uppercase">{video.eyebrow}</div>}
            <h2 className="text-xl font-bold">{video.title}</h2>
            {video.description && <p className="text-muted-foreground max-w-2xl text-sm leading-relaxed">{video.description}</p>}
            {video.actionHref && (
               <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:flex-wrap">
                  <Button
                     size="sm"
                     nativeButton={false}
                     className="cursor-pointer"
                     render={<a href={video.actionHref} target="_blank" rel="noreferrer" />}
                  >
                     {video.actionLabel}
                     <ExternalLink data-icon />
                  </Button>
               </div>
            )}
         </div>
      </Card>
   );
}
