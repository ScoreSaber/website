'use client';

import { Collapsible as CollapsiblePrimitive } from '@base-ui/react/collapsible';

import { cn } from '@/shared/format/helpers';

function Collapsible({ ...props }: CollapsiblePrimitive.Root.Props) {
   return <CollapsiblePrimitive.Root data-slot="collapsible" {...props} />;
}

function CollapsibleTrigger({ ...props }: CollapsiblePrimitive.Trigger.Props) {
   return <CollapsiblePrimitive.Trigger data-slot="collapsible-trigger" {...props} />;
}

function CollapsibleContent({ className, animated = false, ...props }: CollapsiblePrimitive.Panel.Props & { animated?: boolean }) {
   return (
      <CollapsiblePrimitive.Panel
         data-slot="collapsible-content"
         className={cn(animated && 'data-closed:animate-collapsible-up data-open:animate-collapsible-down overflow-hidden', className)}
         {...props}
      />
   );
}

export { Collapsible, CollapsibleTrigger, CollapsibleContent };
