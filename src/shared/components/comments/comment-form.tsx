'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';

import { Result } from 'better-result';
import { ChevronDown, Loader2, OctagonAlert } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslations } from 'use-intl';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Textarea } from '@/components/ui/textarea';

import { useActionMutation } from '@/hooks/use-action-mutation';
import { cn } from '@/shared/format/helpers';
import type { ActionResult } from '@/shared/result/action';
import { readStorageValue, writeStorageValue } from '@/shared/result/storage';

interface CommentFormAction {
   key: string;
   dropdownLabel: string;
   submitLabel: string;
   textareaTone?: 'rt' | 'qat';
   placeholder?: string;
   onSubmit: (content: string) => Promise<ActionResult>;
}

interface CommentFormProps {
   avatar: ReactNode;
   actions: CommentFormAction[];
   storageKey?: string;
   placeholder?: string;
   maxLength?: number;
}

export function CommentForm({ avatar, actions, storageKey, placeholder, maxLength = 4096 }: CommentFormProps) {
   const t = useTranslations();
   const [value, setValue] = useState('');
   const [preferredKey, setPreferredKey] = useState<string | null>(null);
   const [expanded, setExpanded] = useState(false);
   const textareaRef = useRef<HTMLTextAreaElement>(null);

   useEffect(() => {
      if (storageKey) setPreferredKey(Result.unwrapOr(readStorageValue(storageKey), null));
   }, [storageKey]);

   function handleActionChange(key: string) {
      setPreferredKey(key);
      if (storageKey) writeStorageValue(storageKey, key);
   }

   const activeAction = actions.find((action) => action.key === preferredKey) ?? actions[0];
   const mutation = useActionMutation();

   function handleSubmit() {
      const trimmed = value.trim();
      if (!trimmed || trimmed.length > maxLength) return;
      mutation.mutate(() => activeAction.onSubmit(trimmed), {
         onSuccess: () => {
            toast.success(t('comments.commentPosted'));
            setValue('');
            setExpanded(false);
         }
      });
   }

   if (!activeAction) return null;

   const effectivePlaceholder = activeAction.placeholder ?? placeholder ?? t('comments.postReply');
   const switchableActions = actions.filter((action) => action.key !== activeAction.key);

   if (!expanded) {
      return (
         <div className="flex items-start gap-3">
            {avatar}
            <Button
               type="button"
               variant="bare"
               size="bare"
               className="h-8 min-w-0 flex-1 cursor-text justify-start active:!scale-100"
               onClick={() => {
                  setExpanded(true);
                  setTimeout(() => textareaRef.current?.focus(), 0);
               }}
            >
               {effectivePlaceholder}
            </Button>
            <SubmitButton label={activeAction.submitLabel} disabled className="rounded-full" />
         </div>
      );
   }

   const submitDisabled = mutation.isPending || value.trim().length === 0;

   return (
      <div className="flex items-start gap-3">
         {avatar}
         <div className="min-w-0 flex-1">
            <Textarea
               ref={textareaRef}
               placeholder={effectivePlaceholder}
               value={value}
               onChange={(e) => setValue(e.target.value)}
               rows={3}
               maxLength={maxLength}
               size="sm"
               resize="none"
               tone={activeAction.textareaTone}
            />
            {mutation.error && (
               <Alert variant="destructive" className="mt-2">
                  <OctagonAlert className="size-4" />
                  <AlertDescription>{mutation.error.message}</AlertDescription>
               </Alert>
            )}
            <div className="mt-2 flex items-center justify-between">
               <span className="text-muted-foreground text-xs">{t('comments.charCount', { count: value.length, max: maxLength })}</span>
               <div className="flex items-center gap-1.5">
                  <Button
                     variant="muted"
                     size="sm"
                     onClick={() => {
                        setExpanded(false);
                        setValue('');
                        mutation.reset();
                     }}
                  >
                     {t('common.cancel')}
                  </Button>

                  {switchableActions.length > 0 ? (
                     <div className="inline-flex items-center">
                        <SubmitButton
                           label={activeAction.submitLabel}
                           pending={mutation.isPending}
                           disabled={submitDisabled}
                           onClick={handleSubmit}
                           className="rounded-l-full"
                        />
                        <DropdownMenu>
                           <DropdownMenuTrigger
                              render={
                                 <button
                                    type="button"
                                    className={cn(pillSegmentClass, 'border-primary-foreground/15 rounded-r-full border-l px-1.5')}
                                 />
                              }
                           >
                              <ChevronDown className="size-4" />
                           </DropdownMenuTrigger>
                           <DropdownMenuContent align="end">
                              {switchableActions.map((action) => (
                                 <DropdownMenuItem key={action.key} onClick={() => handleActionChange(action.key)}>
                                    {action.dropdownLabel}
                                 </DropdownMenuItem>
                              ))}
                           </DropdownMenuContent>
                        </DropdownMenu>
                     </div>
                  ) : (
                     <SubmitButton
                        label={activeAction.submitLabel}
                        pending={mutation.isPending}
                        disabled={submitDisabled}
                        onClick={handleSubmit}
                        className="rounded-full"
                     />
                  )}
               </div>
            </div>
         </div>
      </div>
   );
}

const pillSegmentClass =
   'bg-primary text-primary-foreground hover:bg-primary/90 relative inline-flex h-8 cursor-pointer items-center justify-center text-xs font-medium transition-colors disabled:pointer-events-none disabled:opacity-50';

function SubmitButton({
   label,
   pending = false,
   disabled,
   onClick,
   className
}: {
   label: string;
   pending?: boolean;
   disabled: boolean;
   onClick?: () => void;
   className: string;
}) {
   return (
      <button type="button" onClick={onClick} disabled={disabled} className={cn(pillSegmentClass, 'px-4', className)}>
         <span className={pending ? 'invisible' : undefined}>{label}</span>
         {pending && <Loader2 className="absolute size-3.5 animate-spin" />}
      </button>
   );
}

export type { CommentFormAction };
