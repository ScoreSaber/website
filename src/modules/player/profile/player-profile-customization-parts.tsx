'use client';

import type { ReactNode } from 'react';

import { ArrowDown, ArrowUp } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';

import { ConditionalOverlay } from '@/shared/components/conditional-overlay';
import { SupporterRequiredOverlay } from '@/shared/components/supporter-required-overlay';
import { cn } from '@/shared/format/helpers';

export function CustomizationTab({
   locked,
   patreonConnected,
   lockTitle,
   lockDescription,
   unlockedContent,
   children
}: {
   locked: boolean;
   patreonConnected: boolean;
   lockTitle: string;
   lockDescription: string;
   unlockedContent?: ReactNode;
   children: ReactNode;
}) {
   return (
      <ScrollArea className="min-h-0 flex-1">
         <div className="flex flex-col gap-5 px-5 py-4">
            <ConditionalOverlay
               shouldShow={() => locked}
               component={SupporterRequiredOverlay}
               componentProps={{ patreonConnected, title: lockTitle, description: lockDescription }}
               className={cn('rounded-md', locked ? 'min-h-80' : 'overflow-visible')}
               contentClassName="flex flex-col gap-5"
               overlayClassName="min-h-80"
            >
               {children}
            </ConditionalOverlay>
            {unlockedContent}
         </div>
      </ScrollArea>
   );
}

export function CustomizationSection({ title, description, children }: { title: string; description: ReactNode; children: ReactNode }) {
   return (
      <section className="flex min-w-0 flex-col gap-3">
         <div className="flex flex-col gap-1">
            <h3 className="text-sm font-semibold">{title}</h3>
            <p className="text-muted-foreground text-xs">{description}</p>
         </div>
         {children}
      </section>
   );
}

export function MoveButtons({
   index,
   count,
   disabled = false,
   onMove
}: {
   index: number;
   count: number;
   disabled?: boolean;
   onMove: (direction: -1 | 1) => void;
}) {
   const t = useTranslations();

   return (
      <div className="flex shrink-0 gap-1">
         <Button
            type="button"
            variant="ghost-icon"
            size="icon-xs"
            disabled={disabled || index <= 0}
            onClick={() => onMove(-1)}
            aria-label={t('player.customization.layout.moveUp')}
         >
            <ArrowUp data-icon />
         </Button>
         <Button
            type="button"
            variant="ghost-icon"
            size="icon-xs"
            disabled={disabled || index === -1 || index >= count - 1}
            onClick={() => onMove(1)}
            aria-label={t('player.customization.layout.moveDown')}
         >
            <ArrowDown data-icon />
         </Button>
      </div>
   );
}

export function moveItem<T>(items: T[], index: number, direction: -1 | 1) {
   const nextIndex = index + direction;
   if (index === -1 || nextIndex < 0 || nextIndex >= items.length) return items;

   const next = [...items];
   next.splice(nextIndex, 0, ...next.splice(index, 1));
   return next;
}
