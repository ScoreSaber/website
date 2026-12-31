import { env } from '@/env';

const localArcviewerHostnames = new Set(['localhost', '0.0.0.0', '127.0.0.1', '[::1]']);

export function getArcviewerUrl(params: Record<string, string>) {
   const arcviewerUrl = new URL(env.NEXT_PUBLIC_ARCVIEWER_URL);
   arcviewerUrl.search = new URLSearchParams(params).toString();

   return arcviewerUrl.toString();
}

export function getReplayArcviewerUrl(params: Record<string, string>) {
   const arcviewerUrl = new URL(env.NEXT_PUBLIC_ARCVIEWER_URL);
   const searchParams = new URLSearchParams(params);

   if (arcviewerUrl.protocol === 'http:' && (localArcviewerHostnames.has(arcviewerUrl.hostname) || arcviewerUrl.hostname.endsWith('.localhost'))) {
      return `/watch/index.html?${searchParams.toString()}`;
   }

   const viewerUrl = new URL('/', arcviewerUrl);
   viewerUrl.pathname = `${arcviewerUrl.pathname.replace(/\/$/, '')}/`;
   viewerUrl.search = searchParams.toString();

   return viewerUrl.toString();
}

export function getScoreCardImageUrl(scoreId: number) {
   return new URL(`/api/preview/replay?scoreId=${scoreId}`, env.NEXT_PUBLIC_ARCVIEWER_URL).toString();
}

const LOOP_SECONDS = 0.5;
const LOOP_KINDS = {
   closeCall: { zoom: 3, slice: true },
   nearMiss: { zoom: 1.5, slice: false }
};

export type ReplayLoopKind = keyof typeof LOOP_KINDS;

export function getReplayLoopArcviewerUrl({
   kind,
   scoreId,
   time,
   embed = false
}: {
   kind: ReplayLoopKind;
   scoreId: number;
   time: number;
   embed?: boolean;
}) {
   const { zoom, slice } = LOOP_KINDS[kind];
   return getReplayArcviewerUrl({
      scoreId: String(scoreId),
      time: String(time),
      speed: '0.1',
      loop: String(LOOP_SECONDS),
      zoom: String(zoom),
      mark: 'true',
      ...(slice && { slice: 'true' }),
      ...(embed && { embed: 'true', settings: JSON.stringify({ replayCamera: 'static', showHitboxes: false, orthoCameraEnabled: false }) })
   });
}
