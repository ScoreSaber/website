'use client';

import { useState } from 'react';

import { FaSearch, FaTimes } from 'react-icons/fa';

import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group';

import { useDebouncedCallback } from '@/hooks/use-debounced-callback';
import { cn } from '@/shared/format/helpers';

interface DebouncedSearchInputProps {
   id: string;
   initialValue?: string;
   placeholder?: string;
   clearLabel?: string;
   srLabel?: string;
   onSearchAction: (value: string | undefined) => void;
   debounceMs?: number;
   minLength?: number;
   isSearchReady?: (value: string) => boolean;
   className?: string;
   inputClassName?: string;
}

export function DebouncedSearchInput({
   id,
   initialValue = '',
   placeholder,
   clearLabel = 'Clear search',
   srLabel,
   onSearchAction,
   debounceMs = 400,
   minLength = 3,
   isSearchReady,
   className,
   inputClassName
}: DebouncedSearchInputProps) {
   const [searchValue, setSearchValue] = useState(initialValue);
   const debouncedSearch = useDebouncedCallback((value: string) => {
      const trimmed = value.trim();
      const ready = isSearchReady ? isSearchReady(trimmed) : trimmed.length >= minLength;
      onSearchAction(ready ? trimmed : undefined);
   }, debounceMs);

   function handleChange(value: string) {
      setSearchValue(value);
      debouncedSearch.run(value);
   }

   return (
      <div className={cn('w-full', className)}>
         {srLabel && (
            <label htmlFor={id} className="sr-only">
               {srLabel}
            </label>
         )}
         <InputGroup className={inputClassName}>
            <InputGroupAddon>
               <FaSearch className="size-3.5" aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
               id={id}
               type="text"
               name="search"
               autoComplete="off"
               value={searchValue}
               onChange={(e) => handleChange(e.target.value)}
               placeholder={placeholder}
            />
            {searchValue && (
               <InputGroupAddon align="inline-end">
                  <InputGroupButton
                     variant="muted"
                     size="icon-xs"
                     aria-label={clearLabel}
                     onClick={() => handleChange('')}
                     className="cursor-pointer"
                  >
                     <FaTimes aria-hidden="true" />
                  </InputGroupButton>
               </InputGroupAddon>
            )}
         </InputGroup>
      </div>
   );
}
