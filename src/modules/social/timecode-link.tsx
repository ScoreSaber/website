'use client';

import type { MouseEvent } from 'react';

import { getRouteApi } from '@tanstack/react-router';

import { parseTimecode } from '@/modules/social/timecode';
import { useReplayPlayer } from '@/modules/watch/replay-player';
import { isRouterClick } from '@/shared/url-state/route-location';
import { sendViewerCommand } from '@/shared/viewer-messages';

const scoreRoute = getRouteApi('/score/$scoreId');

export function TimecodeLink({ scoreId, timecode }: { scoreId: number; timecode: string }) {
   const player = useReplayPlayer();
   const onThisPage = player?.scoreId === scoreId;
   const time = parseTimecode(timecode);
   if (onThisPage && !player.hasReplay) return timecode;

   function handleClick(event: MouseEvent<HTMLAnchorElement>) {
      const frame = onThisPage ? player.frameRef.current : null;
      if (!frame || player?.timeRef.current === null || !isRouterClick(event)) return;

      event.preventDefault();
      sendViewerCommand(frame, { type: 'chroviewer:seek', time });
      frame.scrollIntoView({ behavior: 'smooth', block: 'center' });
   }

   return (
      <scoreRoute.Link
         params={{ scoreId }}
         search={{ time }}
         onClick={handleClick}
         className="text-primary relative z-10 font-medium tabular-nums hover:underline"
      >
         {timecode}
      </scoreRoute.Link>
   );
}
