'use client';

import { useEffect, useRef, useState } from 'react';

import { useTranslations } from 'use-intl';

import { recordReplayView } from '@/modules/scores/actions/member';
import { useReplayPlayer } from '@/modules/watch/replay-player';
import { ViewerFrame } from '@/modules/watch/viewer-frame';
import { getReplayArcviewerUrl } from '@/shared/arcviewer-url';
import { sendViewerCommand, type ViewerMessage } from '@/shared/viewer-messages';

const VIEW_SECONDS = 3;

interface ReplayFrameProps {
   scoreId: number;
   startTime?: number;
   inFeed?: boolean;
   onMessageAction?: (message: ViewerMessage) => void;
}

export function ReplayFrame({ scoreId, startTime, inFeed = false, onMessageAction }: ReplayFrameProps) {
   const t = useTranslations('score');
   const player = useReplayPlayer();
   const viewerSrc = getReplayArcviewerUrl({
      scoreId: scoreId.toString(),
      autoplay: 'true',
      ...(inFeed ? { feed: 'true' } : { header: 'false' }),
      ...(startTime && { time: startTime.toString() })
   });
   const [frameSrc, setFrameSrc] = useState(viewerSrc);
   const readyRef = useRef(false);
   const watchedSecondsRef = useRef(0);

   useEffect(() => {
      watchedSecondsRef.current = 0;
   }, [scoreId]);

   useEffect(() => {
      const frame = player?.frameRef.current;
      if (frame && readyRef.current) {
         sendViewerCommand(frame, { type: 'chroviewer:load', scoreId: scoreId.toString(), time: startTime });
         player.timeRef.current = null;
      } else setFrameSrc(viewerSrc);
   }, [scoreId, startTime]);

   function handleMessage(message: ViewerMessage) {
      if (message.type === 'chroviewer:state') readyRef.current = true;
      if (message.type === 'chroviewer:time' && message.scoreId === scoreId.toString()) {
         if (player) player.timeRef.current = message.time;
         watchedSecondsRef.current += 1;
         if (watchedSecondsRef.current === VIEW_SECONDS) void recordReplayView({ data: scoreId });
      }
      onMessageAction?.(message);
   }

   return <ViewerFrame src={frameSrc} title={t('replayViewer')} frameRef={player?.frameRef} onMessageAction={handleMessage} />;
}
