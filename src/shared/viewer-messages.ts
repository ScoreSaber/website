import { z } from 'zod';

const viewerMessageSchema = z.discriminatedUnion('type', [
   z.object({ type: z.literal('chroviewer:ready') }),
   z.object({ type: z.literal('chroviewer:ended') }),
   z.object({ type: z.literal('chroviewer:failed') }),
   z.object({ type: z.literal('chroviewer:stage'), width: z.number(), height: z.number(), chatOpen: z.boolean() }),
   z.object({ type: z.literal('chroviewer:scroll'), deltaY: z.number() }),
   z.object({ type: z.literal('chroviewer:controls'), visible: z.boolean(), open: z.boolean() }),
   z.object({
      type: z.literal('chroviewer:watching'),
      playerId: z.string(),
      difficulty: z.object({ label: z.string(), rank: z.number().int() })
   }),
   z.object({ type: z.literal('chroviewer:state'), playing: z.boolean(), locked: z.boolean() }),
   z.object({ type: z.literal('chroviewer:time'), time: z.number(), scoreId: z.string().optional() }),
   z.object({ type: z.literal('chroviewer:capture-progress'), id: z.string(), done: z.number().int(), total: z.number().int() }),
   z.object({
      type: z.literal('chroviewer:capture-result'),
      id: z.string(),
      delayMs: z.number().positive(),
      frames: z.array(z.custom<ImageBitmap>((value) => value instanceof ImageBitmap)).min(1)
   }),
   z.object({ type: z.literal('chroviewer:capture-error'), id: z.string(), message: z.string() })
]);

export type ViewerMessage = z.output<typeof viewerMessageSchema>;

export type ViewerCommand =
   | { type: 'chroviewer:load'; scoreId: string; time?: number }
   | { type: 'chroviewer:preload'; scoreIds: string[] }
   | { type: 'chroviewer:spectate'; playerId: string }
   | { type: 'chroviewer:controls'; visible: boolean }
   | { type: 'chroviewer:chat'; open: boolean }
   | { type: 'chroviewer:seek'; time: number }
   | { type: 'chroviewer:play' }
   | { type: 'chroviewer:pause' }
   | { type: 'chroviewer:rate'; rate: number }
   | { type: 'chroviewer:mute'; muted: boolean };

export function sendViewerCommand(iframe: HTMLIFrameElement, command: ViewerCommand) {
   iframe.contentWindow?.postMessage(command, new URL(iframe.src).origin);
}

export function readViewerMessage(event: MessageEvent, iframe: HTMLIFrameElement) {
   if (event.origin !== new URL(iframe.src).origin || event.source !== iframe.contentWindow) return null;
   return viewerMessageSchema.safeParse(event.data).data ?? null;
}
