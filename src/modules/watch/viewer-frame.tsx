'use client';

import { useEffect, useEffectEvent, useRef, type ReactNode, type RefObject } from 'react';

import { Play } from 'lucide-react';

import { FadeInImage } from '@/shared/components/fade-in-image';
import { BLURRED_BG_IMAGE_CLASSES } from '@/shared/format/styling';
import { readViewerMessage, type ViewerMessage } from '@/shared/viewer-messages';

export function ViewerBackdrop({ src, children }: { src: string; children?: ReactNode }) {
   return (
      <>
         <div className="absolute inset-0 opacity-30">
            <FadeInImage src={src} alt="" fill className={BLURRED_BG_IMAGE_CLASSES} sizes="100vw" />
         </div>
         {children && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center text-sm font-medium text-white/80">
               {children}
            </div>
         )}
      </>
   );
}

export function PlayBadge() {
   return (
      <span className="bg-primary text-primary-foreground flex size-14 items-center justify-center rounded-full shadow-lg">
         <Play className="size-6 fill-current" />
      </span>
   );
}

interface ViewerFrameProps {
   src: string;
   title: string;
   frameRef?: RefObject<HTMLIFrameElement | null>;
   onMessageAction?: (message: ViewerMessage) => void;
}

export function ViewerFrame({ src, title, frameRef, onMessageAction }: ViewerFrameProps) {
   const ownFrameRef = useRef<HTMLIFrameElement>(null);
   const iframeRef = frameRef ?? ownFrameRef;
   const handleMessage = useEffectEvent((event: MessageEvent) => {
      const iframe = iframeRef.current;
      const message = iframe && readViewerMessage(event, iframe);
      if (message) onMessageAction?.(message);
   });

   useEffect(() => {
      window.addEventListener('message', handleMessage);
      return () => window.removeEventListener('message', handleMessage);
   }, []);

   useEffect(() => {
      const { audioSession } = navigator;
      if (!audioSession) return;
      audioSession.type = 'playback';
      return () => {
         audioSession.type = 'auto';
      };
   }, []);

   // slight overscan hides arcviewer edge artifacts
   return (
      <iframe
         key={src}
         ref={iframeRef}
         src={src}
         title={title}
         className="absolute -inset-px h-[calc(100%+2px)] w-[calc(100%+2px)] border-0"
         allow="clipboard-write; web-share; fullscreen; autoplay"
         referrerPolicy="no-referrer"
         sandbox="allow-scripts allow-same-origin allow-downloads allow-presentation allow-popups allow-popups-to-escape-sandbox"
         allowFullScreen
      />
   );
}
