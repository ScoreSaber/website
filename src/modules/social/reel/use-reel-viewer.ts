'use client';

import { useState, type RefObject } from 'react';

import { setReelSound, useReelSound } from '@/modules/social/reel/reel-preferences';
import { useWheelStep } from '@/modules/social/reel/reel-scroll';
import { sendViewerCommand, type ViewerCommand, type ViewerMessage } from '@/shared/viewer-messages';

export type ReelViewer = ReturnType<typeof useReelViewer>;

interface ReelViewerOptions {
   frameRef: RefObject<HTMLIFrameElement | null> | undefined;
   scrollRef: RefObject<HTMLDivElement | null>;
   revealed: boolean;
}

export function useReelViewer({ frameRef, scrollRef, revealed }: ReelViewerOptions) {
   const sound = useReelSound();
   const scrollByWheel = useWheelStep(scrollRef);
   const [playback, setPlayback] = useState<{ playing: boolean; locked: boolean } | null>(null);
   const [stage, setStage] = useState<{ width: number; height: number; chatOpen: boolean } | null>(null);
   const [controls, setControls] = useState({ visible: false, open: false });

   function send(command: ViewerCommand) {
      if (frameRef?.current) sendViewerCommand(frameRef.current, command);
   }

   function handleMessage(message: ViewerMessage) {
      switch (message.type) {
         case 'chroviewer:state':
            if (playback === null) send({ type: 'chroviewer:mute', muted: !sound });
            if (playback?.locked && !message.locked) setReelSound(true);
            setPlayback(message);
            break;
         case 'chroviewer:stage':
            setStage(message);
            break;
         case 'chroviewer:controls':
            setControls(message);
            break;
         case 'chroviewer:scroll':
            scrollByWheel(message.deltaY);
      }
   }

   return {
      playback,
      stage,
      controlsVisible: revealed && controls.visible,
      controlsOpen: revealed && controls.open,
      send,
      scrollByWheel,
      showControls: () => {
         if (revealed) send({ type: 'chroviewer:controls', visible: true });
      },
      handleMessage
   };
}
