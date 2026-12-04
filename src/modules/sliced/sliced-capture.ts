import { Result, TaggedError } from 'better-result';

class CardCaptureError extends TaggedError('CardCaptureError')<{
   message: string;
   cause: unknown;
}>() {}

export async function captureCardPng(node: HTMLElement, width: number, height: number) {
   node.dataset.capturing = '';
   const png = await Result.tryPromise({
      try: async () => {
         const { toBlob } = await import('html-to-image');
         const blob = await toBlob(node, {
            pixelRatio: 1,
            canvasWidth: width,
            canvasHeight: height,
            filter: (element) => element.dataset?.exportHidden === undefined
         });
         if (!blob) throw new Error('capture produced no image');
         return blob;
      },
      catch: (cause) => new CardCaptureError({ message: 'failed to capture the card', cause })
   });
   delete node.dataset.capturing;
   return png;
}
