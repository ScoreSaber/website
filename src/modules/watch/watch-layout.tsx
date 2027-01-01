'use client';

import { useLayoutEffect, useRef, type ReactNode } from 'react';

import { Minimize } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';

import type { Immersive } from '@/modules/watch/use-immersive';
import { cn } from '@/shared/format/helpers';
import { useHideOnScroll } from '@/shared/ui-adjacent/use-hide-on-scroll';

interface WatchLayoutProps {
   player: ReactNode;
   rail: ReactNode;
   theatre: boolean;
   immersive: Immersive;
   children: ReactNode;
}

export function WatchLayout({ player, rail, theatre, immersive, children }: WatchLayoutProps) {
   const t = useTranslations('score.watch');
   const headerHidden = useHideOnScroll();
   const stageRef = useRef<HTMLDivElement>(null);
   const fullscreen = immersive.mode !== null;

   useLayoutEffect(() => {
      if (fullscreen) stageRef.current?.showPopover();
   }, [fullscreen]);

   return (
      <div className="@container">
         <div className="flex flex-col @min-[52rem]:grid @min-[52rem]:grid-cols-[minmax(0,1fr)_20rem] @min-[52rem]:grid-rows-[auto_1fr] @min-[76rem]:grid-cols-[minmax(0,1fr)_28rem]">
            <div
               className={cn(
                  'top-(--content-offset-top) z-30 transition-transform duration-300 max-md:sticky',
                  headerHidden && 'max-md:-translate-y-(--content-offset-top)',
                  theatre ? 'border-b @min-[52rem]:col-span-2' : 'md:p-2'
               )}
            >
               <div
                  ref={stageRef}
                  popover={fullscreen ? 'manual' : undefined}
                  data-immersive={immersive.mode ?? undefined}
                  className={cn(
                     'overflow-hidden bg-black',
                     fullscreen ? 'immersive-stage' : 'aspect-video max-h-[calc(100dvh-8rem)] w-full',
                     !fullscreen && !theatre && 'md:rounded-lg'
                  )}
               >
                  <div className="relative size-full">
                     {player}
                     {fullscreen && (
                        <div
                           className={cn(
                              'absolute top-2 left-2 z-20 transition-opacity',
                              !immersive.controlsVisible && 'pointer-events-none opacity-0'
                           )}
                        >
                           <Button type="button" variant="overlay" size="icon" pill aria-label={t('exitFullscreen')} onClick={immersive.exit}>
                              <Minimize />
                           </Button>
                        </div>
                     )}
                  </div>
               </div>
            </div>
            <div className="flex min-w-0 flex-col gap-4 p-4 md:px-6 @min-[52rem]:col-start-1">{children}</div>
            {rail && (
               <div
                  className={cn(
                     'min-w-0 p-4 md:px-6 @min-[52rem]:col-start-2',
                     theatre ? '@min-[52rem]:row-start-2' : '@min-[52rem]:row-span-2 @min-[52rem]:row-start-1'
                  )}
               >
                  {rail}
               </div>
            )}
         </div>
      </div>
   );
}
