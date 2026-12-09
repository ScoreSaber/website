import { Image } from '@/shared/components/image';
import { CHRISTMAS_THEME_ENABLED } from '@/shell/christmas';

export function SiteLogo({ size, alt }: { size: number; alt: string }) {
   if (CHRISTMAS_THEME_ENABLED) {
      return <Image src="/images/christmas-logo.webp" width={size} height={size} alt={alt} priority className="shrink-0 scale-140" />;
   }

   return <Image src="/scoresaber.svg" width={size} height={size} alt={alt} priority className="shrink-0" />;
}
