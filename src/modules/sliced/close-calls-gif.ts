import { Result, TaggedError } from 'better-result';
import { z } from 'zod';

import { captureCardPng } from '@/modules/sliced/sliced-capture';

const GIF_WIDTH = 540;
const GIF_HEIGHT = 960;
const GIF_FPS = 12;
const VIEWER_SILENCE_MS = 30_000;
const SCENE_SMEAR_PX = 1;

export type GifJob = {
   still: ImageBitmap;
   rect: { x: number; y: number; width: number; height: number };
   frames: ImageBitmap[];
   delayMs: number;
};
export type GifProgress = { phase: 'starting' } | { phase: 'capturing'; done: number; total: number } | { phase: 'encoding' };

class GifExportError extends TaggedError('GifExportError')<{
   message: string;
   cause?: unknown;
}> {}

const viewerMessageSchema = z.discriminatedUnion('type', [
   z.object({ type: z.literal('chroviewer:ready') }),
   z.object({ type: z.literal('chroviewer:capture-progress'), id: z.string(), done: z.number().int(), total: z.number().int() }),
   z.object({
      type: z.literal('chroviewer:capture-result'),
      id: z.string(),
      delayMs: z.number().positive(),
      frames: z.array(z.custom<ImageBitmap>((value) => value instanceof ImageBitmap)).min(1)
   }),
   z.object({ type: z.literal('chroviewer:capture-error'), id: z.string(), message: z.string() })
]);

export function exportCloseCallsGif(iframe: HTMLIFrameElement, signal: AbortSignal, onProgress: (progress: GifProgress) => void) {
   return Result.gen(async function* () {
      const card = iframe.closest<HTMLElement>('[data-sliced-card]');
      if (!card) return Result.err(new GifExportError({ message: 'card not found' }));

      const cardBox = card.getBoundingClientRect();
      const sceneBox = iframe.getBoundingClientRect();
      const scaleX = GIF_WIDTH / cardBox.width;
      const scaleY = GIF_HEIGHT / cardBox.height;
      const left = Math.floor((sceneBox.left - cardBox.left) * scaleX) - SCENE_SMEAR_PX;
      const top = Math.floor((sceneBox.top - cardBox.top) * scaleY) - SCENE_SMEAR_PX;
      const rect = {
         x: left,
         y: top,
         width: Math.ceil((sceneBox.right - cardBox.left) * scaleX) + SCENE_SMEAR_PX - left,
         height: Math.ceil((sceneBox.bottom - cardBox.top) * scaleY) + SCENE_SMEAR_PX - top
      };

      const png = yield* Result.await(captureCardPng(card, GIF_WIDTH, GIF_HEIGHT));
      const capture = yield* Result.await(captureLoop(iframe, { width: rect.width, height: rect.height }, signal, onProgress));
      onProgress({ phase: 'encoding' });
      const still = yield* Result.await(
         Result.tryPromise({
            try: () => createImageBitmap(png),
            catch: (cause) => new GifExportError({ message: 'failed to decode the card', cause })
         })
      );
      const bytes = yield* Result.await(encodeInWorker({ still, rect, ...capture }, signal));
      return Result.ok(new Blob([bytes], { type: 'image/gif' }));
   });
}

export function readViewerMessage(event: MessageEvent, iframe: HTMLIFrameElement) {
   if (event.origin !== new URL(iframe.src).origin || event.source !== iframe.contentWindow) return null;
   return viewerMessageSchema.safeParse(event.data).data ?? null;
}

function captureLoop(
   iframe: HTMLIFrameElement,
   size: { width: number; height: number },
   signal: AbortSignal,
   onProgress: (progress: GifProgress) => void
) {
   if (signal.aborted) return Promise.resolve(Result.err(new GifExportError({ message: 'export cancelled' })));

   const id = crypto.randomUUID();
   const { promise, resolve } = Promise.withResolvers<Result<Pick<GifJob, 'frames' | 'delayMs'>, GifExportError>>();
   let silence = 0;

   const settle = (result: Awaited<typeof promise>) => {
      window.clearTimeout(silence);
      window.removeEventListener('message', onMessage);
      signal.removeEventListener('abort', onAbort);
      resolve(result);
   };
   const fail = (message: string) => settle(Result.err(new GifExportError({ message })));
   const wait = () => {
      window.clearTimeout(silence);
      silence = window.setTimeout(() => fail('viewer stopped responding'), VIEWER_SILENCE_MS);
   };
   const onAbort = () => fail('export cancelled');
   const onMessage = (event: MessageEvent) => {
      const message = readViewerMessage(event, iframe);
      if (!message || message.type === 'chroviewer:ready' || message.id !== id) return;
      if (message.type === 'chroviewer:capture-progress') {
         wait();
         onProgress({ phase: 'capturing', done: message.done, total: message.total });
      } else if (message.type === 'chroviewer:capture-result') {
         settle(Result.ok(message));
      } else {
         fail(message.message);
      }
   };

   window.addEventListener('message', onMessage);
   signal.addEventListener('abort', onAbort);
   wait();
   iframe.contentWindow?.postMessage({ type: 'chroviewer:capture-loop', id, ...size, fps: GIF_FPS }, new URL(iframe.src).origin);
   return promise;
}

function encodeInWorker(job: GifJob, signal: AbortSignal) {
   if (signal.aborted) return Promise.resolve(Result.err(new GifExportError({ message: 'export cancelled' })));

   const worker = new Worker(new URL('./close-calls-gif.worker.ts', import.meta.url), { type: 'module' });
   const { promise, resolve } = Promise.withResolvers<Result<Uint8Array<ArrayBuffer>, GifExportError>>();

   const settle = (result: Awaited<typeof promise>) => {
      worker.terminate();
      signal.removeEventListener('abort', onAbort);
      resolve(result);
   };
   const onAbort = () => settle(Result.err(new GifExportError({ message: 'export cancelled' })));

   signal.addEventListener('abort', onAbort);
   worker.addEventListener('message', (event: MessageEvent<Uint8Array<ArrayBuffer>>) => settle(Result.ok(event.data)));
   worker.addEventListener('error', (event) => settle(Result.err(new GifExportError({ message: event.message }))));
   worker.postMessage(job, [job.still, ...job.frames]);
   return promise;
}
