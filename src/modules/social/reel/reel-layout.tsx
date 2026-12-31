'use client';

import { useEffect, useEffectEvent, useLayoutEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react';

import { ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';

import { useAuth } from '@/modules/auth';
import { PlayerFollowButton } from '@/modules/player/operations/member/player-follow-button';
import { stepReel, useReelKeys } from '@/modules/social/reel/reel-scroll';
import type { ReelViewer } from '@/modules/social/reel/use-reel-viewer';
import { ViewerBackdrop } from '@/modules/watch/viewer-frame';
import { FadeInImage } from '@/shared/components/fade-in-image';
import { cn } from '@/shared/format/helpers';

export const REEL_SETTLE_MS = 250;
export const REEL_RENDER_AHEAD = 2;

type StageStyle = CSSProperties & { '--stage-width': string; '--stage-height': string };

export function ReelStage({ children }: { children: ReactNode }) {
   return (
      <div className="dark dark-surface text-foreground pb-safe bg-black max-lg:fixed max-lg:inset-0 lg:h-dvh">
         <div className="relative h-full overflow-hidden">{children}</div>
      </div>
   );
}

export function ReelNotice({ loading, children }: { loading: boolean; children: ReactNode }) {
   return (
      <div className="text-muted-foreground flex h-full items-center justify-center px-8 text-center text-sm">
         {loading ? <Loader2 className="size-6 animate-spin" /> : children}
      </div>
   );
}

interface ReelScrollerProps {
   name: string;
   scrollRef: RefObject<HTMLDivElement | null>;
   viewer: ReelViewer;
   header: ReactNode;
   onActiveIndexAction: (index: number) => void;
   children: ReactNode;
}

export function ReelScroller({ name, scrollRef, viewer, header, onActiveIndexAction, children }: ReelScrollerProps) {
   const t = useTranslations('feed');
   const pageRef = useRef<{ element: HTMLElement; top: number } | null>(null);
   const { stage, controlsVisible, controlsOpen, playback } = viewer;
   const stageStyle: StageStyle = {
      '--stage-width': stage ? `${stage.width}px` : '100%',
      '--stage-height': stage ? `${stage.height}px` : '100%'
   };

   const syncPage = useEffectEvent(() => {
      const scroller = scrollRef.current;
      if (!scroller?.clientHeight) return;
      const page = pageRef.current;
      if (page?.element.isConnected && page.element.offsetTop !== page.top) {
         scroller.scrollTo({ top: page.element.offsetTop, behavior: 'instant' });
      }

      const index = Math.round(scroller.scrollTop / scroller.clientHeight);
      const element = scroller.children[index];
      if (element instanceof HTMLElement) pageRef.current = { element, top: element.offsetTop };
      onActiveIndexAction(index);
   });

   useLayoutEffect(() => syncPage());

   useEffect(() => {
      const scroller = scrollRef.current;
      if (!scroller) return;
      const observer = new ResizeObserver(syncPage);
      observer.observe(scroller);
      scroller.addEventListener('scroll', syncPage);
      return () => {
         observer.disconnect();
         scroller.removeEventListener('scroll', syncPage);
      };
   }, [scrollRef]);

   useReelKeys((event) => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      event.preventDefault();
      stepReel(scrollRef, event.key === 'ArrowDown' ? 1 : -1);
   });

   return (
      <div className="pointer-events-none absolute top-0 left-0 h-(--stage-height) w-(--stage-width)" style={stageStyle}>
         <div
            ref={scrollRef}
            inert={controlsOpen}
            data-scroll-restoration-id={name}
            className={cn(
               'absolute inset-0 snap-y snap-mandatory transition-opacity duration-150 scrollbar-none overflow-y-auto pointer-fine:overflow-y-hidden',
               controlsVisible ? 'pointer-events-none' : 'pointer-events-auto',
               controlsOpen && 'opacity-0',
               playback?.locked && 'clip-reel-unlock'
            )}
            onWheel={({ deltaY }) => window.matchMedia('(pointer: fine)').matches && viewer.scrollByWheel(deltaY)}
         >
            {children}
         </div>
         <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-linear-to-b from-black/70 to-transparent" />
         <div
            inert={controlsOpen}
            className={cn(
               'pointer-events-auto absolute top-1/3 right-4 lg:right-7 z-20 hidden -translate-y-1/2 flex-col gap-2 transition-opacity duration-150 pointer-fine:flex',
               controlsOpen && 'opacity-0'
            )}
         >
            <Button type="button" variant="overlay" size="icon-lg" pill aria-label={t('previous')} onClick={() => stepReel(scrollRef, -1)}>
               <ChevronUp />
            </Button>
            <Button type="button" variant="overlay" size="icon-lg" pill aria-label={t('next')} onClick={() => stepReel(scrollRef, 1)}>
               <ChevronDown />
            </Button>
         </div>
         {header}
      </div>
   );
}

interface ReelPosterProps {
   src: string | undefined;
   revealed: boolean;
   loading: boolean;
}

export function ReelPoster({ src, revealed, loading }: ReelPosterProps) {
   return (
      <div className={cn('absolute inset-0 bg-black transition-opacity duration-300', revealed && 'opacity-0')}>
         {src && (
            <ViewerBackdrop src={src}>
               <FadeInImage src={src} alt="" width={256} height={256} className="size-56 rounded-xl object-cover shadow-2xl" />
               <Loader2 className={cn('mt-4 size-6', loading ? 'animate-spin' : 'invisible')} />
            </ViewerBackdrop>
         )}
      </div>
   );
}

interface ReelCaptionProps {
   rail: ReactNode;
   action?: ReactNode;
   raised?: boolean;
   children: ReactNode;
}

export function ReelCaption({ rail, action, raised = false, children }: ReelCaptionProps) {
   return (
      <div
         className={cn(
            'pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-3 bg-linear-to-t via-black/60 to-transparent px-3 pt-20 pb-3 transition-transform duration-200 lg:px-6 lg:pb-6',
            raised ? '-translate-y-32 from-transparent' : 'from-black/85'
         )}
      >
         <div className="flex items-end gap-3">
            <div className="flex min-w-0 flex-1 flex-col gap-2 *:pointer-events-auto">{children}</div>
            <div className="pointer-events-auto flex shrink-0 flex-col items-center gap-2">{rail}</div>
         </div>
         {action}
      </div>
   );
}

export function ReelFollowButton({ playerId }: { playerId: string }) {
   const { user } = useAuth();
   if (user?.relationships.following.some(({ id }) => id === playerId)) return null;

   return (
      <div className="empty:hidden">
         <PlayerFollowButton playerId={playerId} />
      </div>
   );
}
