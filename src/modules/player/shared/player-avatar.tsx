'use client';

import { useState, type ComponentProps } from 'react';

import type { CssVariables } from '@/modules/player/shared/css-variables';
import { FadeInImage } from '@/shared/components/fade-in-image';
import { cn } from '@/shared/format/helpers';

export function versionedImageUrl(src: string, version?: number | null) {
   return version ? `${src}?v=${version}` : src;
}

export function PlayerAvatar({
   className,
   src,
   version,
   width,
   height,
   ...imageProps
}: Omit<ComponentProps<typeof FadeInImage>, 'onError'> & { version?: number }) {
   const [hasError, setHasError] = useState(false);
   const boxClassName = cn('relative inline-flex h-(--avatar-height) w-(--avatar-width) shrink-0 overflow-hidden rounded-full', className);
   const boxStyle: CssVariables = { '--avatar-width': width ? `${width}px` : undefined, '--avatar-height': height ? `${height}px` : undefined };

   if (hasError) return <div className={cn(boxClassName, 'bg-muted')} style={boxStyle} />;

   return (
      <span className={boxClassName} style={boxStyle}>
         <FadeInImage
            {...imageProps}
            src={src && versionedImageUrl(src, version)}
            width={width}
            height={height}
            fill
            className="object-cover"
            onError={() => setHasError(true)}
         />
      </span>
   );
}
