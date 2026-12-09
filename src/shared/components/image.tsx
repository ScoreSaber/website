import type { ImgHTMLAttributes } from 'react';

import { cn } from '@/shared/format/helpers';

type ImageProps = ImgHTMLAttributes<HTMLImageElement> & {
   src: string;
   alt: string;
   priority?: boolean;
   fill?: boolean;
   unoptimized?: boolean;
};

export function Image({ priority, fill, unoptimized: _unoptimized, alt, loading, fetchPriority, className, ...props }: ImageProps) {
   return (
      <img
         {...props}
         alt={alt}
         loading={priority ? 'eager' : loading}
         fetchPriority={priority ? 'high' : fetchPriority}
         className={cn('text-transparent', fill && 'absolute inset-0 size-full object-cover', className)}
      />
   );
}
