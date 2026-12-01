import { Image } from '@/shared/components/image';
import { cn } from '@/shared/format/helpers';
import { CHRISTMAS_THEME_ENABLED } from '@/shell/christmas';

const CHRISTMAS_SCALE = 1.4;

export function SiteLogo({ size, alt, className }: { size: number; alt: string; className?: string }) {
   if (!CHRISTMAS_THEME_ENABLED) {
      return <Image src="/scoresaber.svg" width={size} height={size} alt={alt} priority className={cn('shrink-0', className)} />;
   }

   const artSize = Math.round(size * CHRISTMAS_SCALE);

   return (
      <Image
         src="/images/christmas-logo.webp"
         width={artSize}
         height={artSize}
         alt={alt}
         priority
         className={cn('max-w-none shrink-0', className)}
         style={{ margin: (size - artSize) / 2 }}
      />
   );
}
