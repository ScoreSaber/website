'use client';

import { type ComponentProps, memo, useEffect, useRef, useState } from 'react';

import { cn } from '@/shared/format/helpers';

type FadeInImageProps = Omit<ComponentProps<'img'>, 'ref'> & {
   alt: string;
   fill?: boolean;
   unoptimized?: boolean;
   priority?: boolean;
};

function FadeInImageImpl({ className, onLoad, fill, unoptimized: _unoptimized, priority, alt, loading, fetchPriority, ...props }: FadeInImageProps) {
   // priority images skip the skeleton and the fade
   const [phase, setPhase] = useState<'loading' | 'fading-in' | 'shown'>(priority ? 'shown' : 'loading');
   const imgRef = useRef<HTMLImageElement>(null);

   // cached images can finish before hydration attaches onLoad
   useEffect(() => {
      const img = imgRef.current;
      if (img?.complete && img.naturalWidth > 0) setPhase((current) => (current === 'loading' ? 'fading-in' : current));
   }, []);

   return (
      <div className={cn('relative isolate', fill ? 'absolute inset-0' : 'inline-flex')}>
         <img
            {...props}
            alt={alt}
            ref={imgRef}
            loading={priority ? 'eager' : (loading ?? 'lazy')}
            fetchPriority={priority ? 'high' : fetchPriority}
            className={cn(
               'text-transparent',
               fill && 'absolute inset-0 size-full',
               phase === 'loading' && 'bg-accent animate-pulse',
               phase === 'fading-in' && 'motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300',
               className
            )}
            onLoad={(e) => {
               setPhase((current) => (current === 'loading' ? 'fading-in' : current));
               onLoad?.(e);
            }}
         />
      </div>
   );
}

export const FadeInImage = memo(FadeInImageImpl);
