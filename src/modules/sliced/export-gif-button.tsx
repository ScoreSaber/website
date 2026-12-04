import { useEffect, useRef, useState, type RefObject } from 'react';

import { Result } from 'better-result';
import { toast } from 'sonner';
import { useTranslations } from 'use-intl';

import { exportCloseCallsGif, type GifProgress } from '@/modules/sliced/close-calls-gif';

export function ExportGifButton({
   iframeRef,
   ready,
   fileName
}: {
   iframeRef: RefObject<HTMLIFrameElement | null>;
   ready: boolean;
   fileName: string;
}) {
   const t = useTranslations('sliced');
   const [progress, setProgress] = useState<GifProgress | null>(null);
   const abortRef = useRef<AbortController>(null);

   useEffect(() => () => abortRef.current?.abort(), []);

   async function exportGif() {
      const iframe = iframeRef.current;
      if (!iframe) return;
      const controller = new AbortController();
      abortRef.current = controller;
      setProgress({ phase: 'starting' });

      const gif = await exportCloseCallsGif(iframe, controller.signal, setProgress);
      if (controller.signal.aborted) return;
      setProgress(null);
      if (Result.isError(gif)) {
         toast.error(t('exportGif.failed'));
         return;
      }

      const url = URL.createObjectURL(gif.value);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      link.click();
      URL.revokeObjectURL(url);
   }

   return (
      <button type="button" disabled={!ready || progress !== null} onClick={() => void exportGif()}>
         {progress === null
            ? t('exportGif.label')
            : progress.phase === 'starting'
              ? t('exportGif.starting')
              : progress.phase === 'encoding'
                ? t('exportGif.encoding')
                : t('exportGif.capturing', { done: progress.done, total: progress.total })}
      </button>
   );
}
