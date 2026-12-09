'use client';

import { useEffect, useRef } from 'react';

import { useRouterState } from '@tanstack/react-router';

const START_PROGRESS = 0.08;
const MAX_PROGRESS = 0.994;
const TRICKLE_RATE = 0.02;
const TRICKLE_MS = 200;
const FADE_MS = 200;
const CLICK_SETTLE_MS = 120;
const MAX_LOAD_MS = 10000;

type Timer = 'trickle' | 'finish' | 'clickSettle' | 'maxLoad';

function advance(current: number, amount: number) {
   return Math.min(current + amount, MAX_PROGRESS);
}

function renderBar(progress: number | null) {
   if (progress === null) {
      document.getElementById('nprogress')?.remove();
      return;
   }

   let root = document.getElementById('nprogress');
   if (!root) {
      root = document.createElement('div');
      root.id = 'nprogress';
      root.setAttribute('aria-hidden', 'true');
      root.innerHTML = '<div class="bar"><div class="peg"></div></div>';
      document.body.append(root);
   }

   const bar = root.querySelector<HTMLElement>('.bar');
   if (!bar) return;
   bar.style.transform = `translate3d(${(progress - 1) * 100}%,0,0)`;
   bar.style.opacity = progress === 1 ? '0' : '1';
}

export function RouteTopLoader() {
   const isLoading = useRouterState({ select: (state) => state.isLoading });
   const locationHref = useRouterState({ select: (state) => state.location.href });
   // null = hidden, below 1 = loading, 1 = fading out
   const progress = useRef<number | null>(null);
   const timers = useRef<Partial<Record<Timer, number>>>({});
   const isLoadingRef = useRef(isLoading);
   const didMount = useRef(false);

   function clear(...names: Timer[]) {
      for (const name of names) {
         window.clearTimeout(timers.current[name]);
         delete timers.current[name];
      }
   }

   function schedule(name: Timer, callback: () => void, ms: number) {
      clear(name);
      timers.current[name] = window.setTimeout(callback, ms);
   }

   function setProgress(next: number | null) {
      progress.current = next;
      renderBar(next);
   }

   function trickle() {
      if (progress.current === null || progress.current >= 1) return;

      schedule(
         'trickle',
         () => {
            if (progress.current === null) return;
            setProgress(advance(progress.current, Math.random() * TRICKLE_RATE));
            trickle();
         },
         TRICKLE_MS
      );
   }

   function start() {
      clear('finish', 'clickSettle', 'maxLoad');
      setProgress(progress.current === null || progress.current >= 1 ? START_PROGRESS : progress.current);
      trickle();
      schedule('maxLoad', done, MAX_LOAD_MS);
   }

   function done() {
      if (progress.current === null) return;

      clear('trickle', 'finish', 'clickSettle', 'maxLoad');
      setProgress(advance(progress.current, 0.3 + 0.5 * Math.random()));
      schedule(
         'finish',
         () => {
            setProgress(1);
            schedule('finish', () => setProgress(null), FADE_MS);
         },
         FADE_MS
      );
   }

   useEffect(() => {
      isLoadingRef.current = isLoading;

      if (!didMount.current) {
         didMount.current = true;
         return;
      }

      if (isLoading) start();
      else done();
   }, [isLoading]);

   useEffect(() => {
      if (didMount.current && !isLoading && progress.current !== null) done();
   }, [locationHref]);

   useEffect(() => {
      function handleClick(event: MouseEvent) {
         if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

         const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
         if (!(anchor instanceof HTMLAnchorElement)) return;
         if (anchor.closest('[data-route-top-loader-skip]')) return;
         if (anchor.target || anchor.hasAttribute('download')) return;
         if (['tel:', 'mailto:', 'sms:', 'blob:', 'download:'].some((protocol) => anchor.href.startsWith(protocol))) return;

         const current = new URL(window.location.href);
         const next = new URL(anchor.href, window.location.href);
         if (current.hostname.replace(/^www\./, '') !== next.hostname.replace(/^www\./, '')) return;

         const isSameHref = current.href === next.href;
         const isHashAnchor = current.href.replace(current.hash, '') === next.href.replace(next.hash, '') && current.hash !== next.hash;

         start();
         if (isSameHref || isHashAnchor || !next.href.startsWith('http')) {
            done();
            return;
         }

         schedule(
            'clickSettle',
            () => {
               if (!isLoadingRef.current) done();
            },
            CLICK_SETTLE_MS
         );
      }

      document.addEventListener('click', handleClick, true);

      return () => {
         document.removeEventListener('click', handleClick, true);
         clear('trickle', 'finish', 'clickSettle', 'maxLoad');
         renderBar(null);
      };
   }, []);

   return null;
}
