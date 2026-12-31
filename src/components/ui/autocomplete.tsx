'use client';

import { Autocomplete as AutocompletePrimitive } from '@base-ui/react/autocomplete';

import { cn } from '@/shared/format/helpers';

const Autocomplete = AutocompletePrimitive.Root;
const AutocompleteInput = AutocompletePrimitive.Input;

function AutocompleteContent({ children }: Pick<AutocompletePrimitive.List.Props, 'children'>) {
   return (
      <AutocompletePrimitive.Portal>
         <AutocompletePrimitive.Positioner align="start" sideOffset={4} className="isolate z-50">
            <AutocompletePrimitive.Popup
               data-slot="autocomplete-content"
               className="bg-popover text-popover-foreground w-72 max-w-(--available-width) rounded-md border shadow-md"
            >
               <AutocompletePrimitive.List className="max-h-(--available-height) overflow-y-auto p-1">{children}</AutocompletePrimitive.List>
            </AutocompletePrimitive.Popup>
         </AutocompletePrimitive.Positioner>
      </AutocompletePrimitive.Portal>
   );
}

function AutocompleteItem({ className, ...props }: AutocompletePrimitive.Item.Props) {
   return (
      <AutocompletePrimitive.Item
         data-slot="autocomplete-item"
         className={cn(
            'data-highlighted:bg-accent flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none',
            className
         )}
         {...props}
      />
   );
}

export { Autocomplete, AutocompleteInput, AutocompleteContent, AutocompleteItem };
