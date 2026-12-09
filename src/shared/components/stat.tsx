import type { IconType } from 'react-icons';

import { cn } from '@/shared/format/helpers';

interface StatProps extends React.ComponentProps<'div'> {
   icon?: IconType | React.ComponentType<{ className?: string }>;
   label?: string;
   labelClassName?: string;
   valueClassName?: string;
   iconClassName?: string;
}

export function Stat({ icon: Icon, label, children, className, labelClassName, valueClassName, iconClassName, ...props }: StatProps) {
   return (
      <div
         className={cn('bg-secondary/35 text-muted-foreground inline-flex items-center gap-2 rounded-md border px-2.5 py-1 text-xs', className)}
         {...props}
      >
         {Icon ? <Icon className={cn('size-3 shrink-0', iconClassName)} /> : null}
         {label ? <span className={cn('cursor-default select-none', labelClassName)}>{label}</span> : null}
         <span className={cn('text-foreground font-semibold', valueClassName)}>{children}</span>
      </div>
   );
}
