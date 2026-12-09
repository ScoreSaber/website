'use client';

import { badgeVariants } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

import { cn } from '@/shared/format/helpers';
import { getDifficultyBgClass } from '@/shared/format/styling';

interface DifficultyPillProps {
   difficultyValue: number;
   difficultyName: string;
   starValue?: number;
   size?: 'default' | 'compact';
   className?: string;
}

export function DifficultyPill({ difficultyValue, difficultyName, starValue, size = 'default', className }: DifficultyPillProps) {
   const displayValue = starValue ? `${starValue.toFixed(2)}★` : difficultyName;
   const badge = (
      <span
         data-slot="badge"
         data-variant="difficulty"
         className={cn(
            badgeVariants({ variant: 'difficulty', size: size === 'compact' ? 'xs' : 'default' }),
            getDifficultyBgClass(difficultyValue),
            starValue && 'cursor-help',
            size === 'compact' && 'max-w-10',
            className
         )}
      >
         {displayValue}
      </span>
   );

   // no tooltip when showing the fallback difficulty name -- it would just repeat what's already visible
   if (!starValue) {
      return badge;
   }

   return (
      <Tooltip>
         <TooltipTrigger render={badge} />
         <TooltipContent>
            <p>{difficultyName}</p>
         </TooltipContent>
      </Tooltip>
   );
}
