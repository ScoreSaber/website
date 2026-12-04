import { applyPalette, GIFEncoder, quantize } from 'gifenc';

import type { GifJob } from '@/modules/sliced/close-calls-gif';

const CARD_COLOURS = 96;
const REPLAY_COLOURS = 159;
const UNCHANGED_INDEX = 255;

addEventListener('message', ({ data: { still, rect, frames, delayMs } }: MessageEvent<GifJob>) => {
   const { width, height } = still;
   const card = new OffscreenCanvas(width, height).getContext('2d');
   const replay = new OffscreenCanvas(rect.width, rect.height * frames.length).getContext('2d');
   if (!card || !replay) throw new Error('canvas unavailable');

   card.drawImage(still, 0, 0);
   card.drawImage(frames[0], rect.x, rect.y, rect.width, rect.height);
   still.close();
   frames.forEach((frame, index) => {
      replay.drawImage(frame, 0, index * rect.height, rect.width, rect.height);
      frame.close();
   });
   const cardPixels = card.getImageData(0, 0, width, height).data;
   const replayPixels = replay.getImageData(0, 0, rect.width, rect.height * frames.length).data;
   const palette = [...quantize(cardPixels, CARD_COLOURS), ...quantize(replayPixels, REPLAY_COLOURS)];

   const cardIndex = applyPalette(cardPixels, palette);
   const replayIndex = applyPalette(replayPixels, palette);
   const indexed = frames.map((_, frame) => {
      const index = cardIndex.slice();
      for (let row = 0; row < rect.height; row++) {
         const start = (frame * rect.height + row) * rect.width;
         index.set(replayIndex.subarray(start, start + rect.width), (rect.y + row) * width + rect.x);
      }
      return index;
   });

   const encoder = GIFEncoder();
   indexed.forEach((index, frame) => {
      if (frame === 0) {
         encoder.writeFrame(index, width, height, { palette, delay: delayMs, repeat: 0 });
         return;
      }
      const previous = indexed[frame - 1];
      encoder.writeFrame(
         index.map((value, pixel) => (value === previous[pixel] ? UNCHANGED_INDEX : value)),
         width,
         height,
         { delay: delayMs, transparent: true, transparentIndex: UNCHANGED_INDEX, dispose: 1 }
      );
   });
   encoder.finish();

   const bytes = encoder.bytes();
   postMessage(bytes, { transfer: [bytes.buffer] });
});
