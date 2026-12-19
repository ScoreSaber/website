import { useState } from 'react';

import { useHydrated, useLocation } from '@tanstack/react-router';
import { Result } from 'better-result';
import { Play, X } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { PPV3_VIDEO, PPV3_VIDEO_ENABLED } from './video';

import { cn } from '@/shared/format/helpers';
import { hasAcknowledgedCookieNotice } from '@/shared/privacy/consent-storage';
import { readStorageValue, writeStorageValue } from '@/shared/result/storage';

const dismissedKey = 'scoresaber-ppv3-video-dismissed';

export function PPv3VideoPromo({ teaser = false }: { teaser?: boolean }) {
   const t = useTranslations();
   const pathname = useLocation({ select: (location) => location.pathname });
   const hydrated = useHydrated();
   const [closed, setClosed] = useState(false);

   if (!PPV3_VIDEO_ENABLED || closed) return null;
   if (!teaser) {
      if (!hydrated || pathname === '/' || pathname.startsWith('/sliced') || pathname === '/login') return null;
      if (!hasAcknowledgedCookieNotice()) return null;
      if (Result.unwrapOr(readStorageValue(dismissedKey), null) === PPV3_VIDEO.href) return null;
   }

   function dismiss() {
      setClosed(true);
      writeStorageValue(dismissedKey, PPV3_VIDEO.href);
   }

   return (
      <aside
         className={cn(
            '@container fixed z-1600 overflow-hidden rounded-xl bg-black font-sans text-white shadow-xl ring-1 ring-white/20',
            teaser
               ? 'ppv3-video bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-3'
               : 'right-3 bottom-[calc(var(--content-offset-bottom)+0.75rem)] w-[min(19rem,75vw)] lg:right-4 lg:bottom-4'
         )}
      >
         <a
            href={PPV3_VIDEO.href}
            target="_blank"
            rel="noreferrer"
            onClick={dismiss}
            aria-label={t('ppv3.videoTitle')}
            className="group relative block aspect-video focus-visible:outline-2 focus-visible:-outline-offset-2"
         >
            <img src={PPV3_VIDEO.imageUrl} alt="" className="size-full" />
            <span className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-linear-to-t from-black via-black/80 to-transparent px-3 pt-5 pb-2.5 text-sm font-semibold group-hover:underline">
               <Play aria-hidden className="size-4 shrink-0 fill-current" />
               <span className="hidden @min-[13rem]:inline">{t('home.rankedBatch.watchAction')}</span>
            </span>
         </a>
         <button
            type="button"
            className="absolute top-1.5 right-1.5 grid size-8 cursor-pointer place-items-center rounded-full bg-black/80 hover:bg-black"
            aria-label={t('ppv3.dismissVideo')}
            onClick={dismiss}
         >
            <X aria-hidden className="size-4" />
         </button>
      </aside>
   );
}
