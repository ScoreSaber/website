import { BeatSaberParticles } from './beat-saber-particles';

import { cn } from '@/shared/format/helpers';
import { CHRISTMAS_THEME_ENABLED } from '@/shell/christmas';

import styles from './beat-saber-background.module.css';

export function BeatSaberPageBackground() {
   return (
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden>
         <div className={cn('absolute inset-0 overflow-hidden', CHRISTMAS_THEME_ENABLED ? styles.christmasBackground : styles.menuBackground)}>
            <BeatSaberParticles />
            <div
               className={cn('absolute inset-x-[-20%] bottom-[-18%] h-[58%]', CHRISTMAS_THEME_ENABLED ? styles.christmasFloorHaze : styles.floorHaze)}
            />
            <div className={cn('absolute inset-0', styles.vignette)} />
         </div>
         <div className={cn('absolute inset-x-0 top-[10rem] bottom-0', styles.pageDarkening)} />
      </div>
   );
}
