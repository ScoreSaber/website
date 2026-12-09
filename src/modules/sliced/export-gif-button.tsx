import { useEffect, useRef, useState, type RefObject } from 'react';

import { Result } from 'better-result';
import { toast } from 'sonner';
import { useTranslations } from 'use-intl';

import { exportCloseCallsGif, type GifProgress } from '@/modules/sliced/close-calls-gif';

type ExportState = { phase: 'idle' } | GifProgress;

const IDLE_STATE: ExportState = { phase: 'idle' };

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
   const [state, setState] = useState<ExportState>(IDLE_STATE);
   const abortRef = useRef<AbortController>(null);

   useEffect(() => () => abortRef.current?.abort(), []);

   async function exportGif() {
      const iframe = iframeRef.current;
      if (!iframe) return;
      const controller = new AbortController();
      abortRef.current = controller;
      setState({ phase: 'starting' });

      const gif = await exportCloseCallsGif(iframe, controller.signal, setState);
      if (controller.signal.aborted) return;
      setState(IDLE_STATE);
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
      <button type="button" disabled={!ready || state.phase !== 'idle'} onClick={() => void exportGif()}>
         {exportLabel(state, t)}
      </button>
   );
}

function exportLabel(state: ExportState, t: ReturnType<typeof useTranslations<'sliced'>>) {
   switch (state.phase) {
      case 'idle':
         return t('exportGif.label');
      case 'starting':
         return t('exportGif.starting');
      case 'capturing':
         return t('exportGif.capturing', { done: state.done, total: state.total });
      case 'encoding':
         return t('exportGif.encoding');
   }
}
