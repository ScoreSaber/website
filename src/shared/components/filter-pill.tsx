'use client';

import { Button } from '@/components/ui/button';

interface FilterPillProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
   active?: boolean;
   icon?: React.ComponentType<{ className?: string }>;
}

export function FilterPill({ active, icon: Icon, children, ...props }: FilterPillProps) {
   return (
      <Button variant="filter" size="filter" pill data-state={active ? 'active' : undefined} {...props}>
         {Icon && <Icon className="size-2.5 sm:size-3" />}
         {children}
      </Button>
   );
}
