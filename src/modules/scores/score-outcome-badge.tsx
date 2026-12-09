'use client';

import { LogOut, RotateCcw, X } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Stat } from '@/shared/components/stat';
import { cn } from '@/shared/format/helpers';

type NonClearOutcome = 'FAIL' | 'QUIT' | 'RESTART';

interface ScoreOutcomeBadgeProps {
   outcome: NonClearOutcome;
   time: number;
   statClassName?: string;
   iconClassName?: string;
}

export function ScoreOutcomeBadge({ outcome, time, statClassName, iconClassName }: ScoreOutcomeBadgeProps) {
   const t = useTranslations();
   const style = getOutcomeStyle(outcome);

   return (
      <Stat
         icon={style.icon}
         className={cn(statClassName, 'cursor-default', style.className)}
         valueClassName="text-inherit"
         iconClassName={iconClassName}
      >
         <span className="whitespace-nowrap tabular-nums">{t(style.labelKey, { time: formatOutcomeTime(time) })}</span>
      </Stat>
   );
}

export function formatOutcomeTime(seconds: number) {
   const total = Math.max(0, Math.floor(seconds));
   const minutes = Math.floor(total / 60);
   const secs = total % 60;
   return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

type OutcomeStyle = {
   icon: typeof X;
   className: string;
   labelKey: 'score.outcomeFailAt' | 'score.outcomeQuitAt' | 'score.outcomeRestartAt';
};

function getOutcomeStyle(outcome: NonClearOutcome): OutcomeStyle {
   switch (outcome) {
      case 'FAIL':
         return {
            icon: X,
            className: 'border-score-combo-broken/50 bg-score-combo-broken/10 text-score-combo-broken',
            labelKey: 'score.outcomeFailAt'
         };
      case 'QUIT':
         return {
            icon: LogOut,
            className: 'border-outcome-quit/50 bg-outcome-quit/10 text-outcome-quit',
            labelKey: 'score.outcomeQuitAt'
         };
      case 'RESTART':
         return {
            icon: RotateCcw,
            className: 'border-outcome-restart/50 bg-outcome-restart/10 text-outcome-restart',
            labelKey: 'score.outcomeRestartAt'
         };
   }
}
