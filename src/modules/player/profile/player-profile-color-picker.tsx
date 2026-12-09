'use client';

import { useState } from 'react';

import { HexColorPicker } from 'react-colorful';

import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

import type { CssVariables } from '@/modules/player/shared/css-variables';

export function PlayerProfileColorPicker({
   disabled,
   id,
   inputLabel,
   label,
   value,
   onChange
}: {
   disabled: boolean;
   id: string;
   inputLabel: string;
   label: string;
   value: string;
   onChange: (value: string) => void;
}) {
   const [open, setOpen] = useState(false);
   const [syncedValue, setSyncedValue] = useState(value);
   const [hexInput, setHexInput] = useState(value);
   const [draftColor, setDraftColor] = useState(value);

   const swatchVariables: CssVariables = { '--picker-color': value };

   if (value !== syncedValue) {
      setSyncedValue(value);
      setHexInput(value);
      setDraftColor(value);
   }

   function commitColor(color: string) {
      setDraftColor(color);
      setHexInput(color);
      if (color !== value) onChange(color);
   }

   function commitHexInput() {
      const color = parseHexColor(hexInput);
      if (color) commitColor(color);
      else setHexInput(draftColor);
   }

   return (
      <Popover
         open={open}
         onOpenChange={(nextOpen) => {
            if (!nextOpen) commitHexInput();
            setOpen(nextOpen);
         }}
      >
         <PopoverTrigger
            render={
               <button
                  id={id}
                  type="button"
                  disabled={disabled}
                  aria-label={label}
                  title={label}
                  className="focus-visible:ring-ring/50 size-8 rounded-md bg-(--picker-color) outline-none focus-visible:ring-3 disabled:pointer-events-none disabled:opacity-50"
                  style={swatchVariables}
               />
            }
         />
         <PopoverContent className="w-60">
            <div className="flex flex-col gap-3">
               <HexColorPicker
                  aria-label={label}
                  className="profile-color-picker"
                  color={draftColor}
                  onChange={(color) => {
                     setDraftColor(color);
                     setHexInput(color);
                  }}
                  onChangeEnd={commitColor}
               />
               <Input
                  aria-label={inputLabel}
                  aria-invalid={!parseHexColor(hexInput)}
                  autoCapitalize="none"
                  autoComplete="off"
                  maxLength={7}
                  placeholder="#rrggbb"
                  spellCheck={false}
                  value={hexInput}
                  onBlur={commitHexInput}
                  onChange={(event) => setHexInput(event.currentTarget.value)}
                  onKeyDown={(event) => {
                     if (event.key === 'Enter') {
                        commitHexInput();
                        event.currentTarget.blur();
                     } else if (event.key === 'Escape') {
                        setDraftColor(value);
                        setHexInput(value);
                        setOpen(false);
                     }
                  }}
               />
            </div>
         </PopoverContent>
      </Popover>
   );
}

function parseHexColor(value: string) {
   const hex = value.trim().replace(/^#/, '').toLowerCase();
   if (/^[0-9a-f]{3}$/.test(hex)) return `#${hex.replace(/./g, '$&$&')}`;
   return /^[0-9a-f]{6}$/.test(hex) ? `#${hex}` : null;
}
