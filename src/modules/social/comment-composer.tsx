'use client';

import { useRef, useState, type ComponentProps } from 'react';

import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { Clock, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslations } from 'use-intl';

import { Autocomplete, AutocompleteContent, AutocompleteInput, AutocompleteItem } from '@/components/ui/autocomplete';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

import { PlayerAvatar } from '@/modules/player/shared/player-avatar';
import { getMentionQuery, textToMentions, type Mention } from '@/modules/social/mentions';
import { useRefreshSocial } from '@/modules/social/queries';
import { formatTimecode } from '@/modules/social/timecode';
import { useReplayPlayer } from '@/modules/watch/replay-player';
import { api } from '@/shared/api/ApiInstance';
import { CountryImage } from '@/shared/components/country-image';
import { cn } from '@/shared/format/helpers';
import { unwrapAction, type ActionResult } from '@/shared/result/action';
import { optionalApiData } from '@/shared/result/api';

const MAX_LENGTH = 1000;

interface CommentComposerProps {
   placeholder: string;
   submitLabel: string;
   initialText?: string;
   initialMentions?: Mention[];
   autoFocus?: boolean;
   onSubmitAction: (content: string) => Promise<ActionResult>;
   onCloseAction?: () => void;
}

export function CommentComposer({
   placeholder,
   submitLabel,
   initialText = '',
   initialMentions = [],
   autoFocus = false,
   onSubmitAction,
   onCloseAction
}: CommentComposerProps) {
   const t = useTranslations();
   const refreshSocial = useRefreshSocial();
   const replayPlayer = useReplayPlayer();
   const textareaRef = useRef<HTMLTextAreaElement>(null);
   const [text, setText] = useState(initialText);
   const [mentions, setMentions] = useState(initialMentions);
   const [caret, setCaret] = useState(initialText.length);
   const [active, setActive] = useState(autoFocus);
   const highlightedRef = useRef<Mention>(undefined);
   const [dismissedQuery, setDismissedQuery] = useState<string | null>(null);

   const content = textToMentions(text.trim(), mentions);
   const mentionQuery = active ? getMentionQuery(text.slice(0, caret), mentions) : null;
   const { data: matches } = useQuery({
      queryKey: ['mentionSearch', mentionQuery],
      queryFn: () => optionalApiData(api.player.playerControllerGetPlayers({ search: mentionQuery ?? '', limit: 5 })),
      enabled: mentionQuery !== null,
      placeholderData: keepPreviousData,
      staleTime: 60_000
   });
   const suggestions = mentionQuery !== null && mentionQuery !== dismissedQuery ? (matches?.data ?? []) : [];

   const submission = useMutation({
      mutationFn: async () => unwrapAction(await onSubmitAction(content)),
      onSuccess: () => {
         void refreshSocial();
         close();
      },
      onError: (error) => toast.error(error.message)
   });
   const canSubmit = content.length > 0 && content.length <= MAX_LENGTH && !submission.isPending;

   function close() {
      setText('');
      setMentions([]);
      setActive(false);
      textareaRef.current?.blur();
      onCloseAction?.();
   }

   function selectMention(player: Mention) {
      if (mentionQuery === null) return;
      setMentions([...mentions.filter(({ name }) => name !== player.name), { id: player.id, name: player.name }]);
      insertText(`${player.name} `, caret - mentionQuery.length);
   }

   function insertTimecode() {
      const needsSpace = caret > 0 && !/\s/.test(text[caret - 1]);
      insertText(`${needsSpace ? ' ' : ''}${formatTimecode(replayPlayer?.timeRef.current ?? 0)} `);
   }

   function insertText(inserted: string, start = caret) {
      const nextCaret = start + inserted.length;
      setText(`${text.slice(0, start)}${inserted}${text.slice(caret)}`);
      setCaret(nextCaret);
      requestAnimationFrame(() => {
         textareaRef.current?.focus();
         textareaRef.current?.setSelectionRange(nextCaret, nextCaret);
      });
   }

   const handleKeyDown: ComponentProps<typeof AutocompleteInput>['onKeyDown'] = (event) => {
      if (suggestions.length === 0 || event.key === 'Home' || event.key === 'End') event.preventBaseUIHandler();
      if (event.nativeEvent.isComposing) return;

      if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
         event.preventDefault();
         if (canSubmit) submission.mutate();
      } else if (event.key === 'Tab' && !event.shiftKey && suggestions.length > 0 && highlightedRef.current) {
         event.preventDefault();
         event.preventBaseUIHandler();
         selectMention(highlightedRef.current);
      }
   };

   return (
      <div className="@container min-w-0 flex-1">
         <Autocomplete
            items={suggestions}
            value={text}
            mode="none"
            autoHighlight="always"
            open={suggestions.length > 0}
            onOpenChange={(open, { reason }) => {
               if (!open && reason !== 'item-press') setDismissedQuery(mentionQuery);
            }}
            onItemHighlighted={(player) => {
               highlightedRef.current = player;
            }}
         >
            <AutocompleteInput
               onKeyDown={handleKeyDown}
               render={
                  <Textarea
                     ref={textareaRef}
                     placeholder={placeholder}
                     aria-label={placeholder}
                     autoFocus={autoFocus}
                     rows={1}
                     size="sm"
                     resize="none"
                     className="field-sizing-content max-h-60 min-h-9"
                     onFocus={() => setActive(true)}
                     onChange={(event) => {
                        setText(event.target.value);
                        setCaret(event.target.selectionStart);
                     }}
                     onSelect={(event) => setCaret(event.currentTarget.selectionStart)}
                  />
               }
            />
            <AutocompleteContent>
               {(player: (typeof suggestions)[number]) => (
                  <AutocompleteItem key={player.id} value={player} onClick={() => selectMention(player)}>
                     <PlayerAvatar src={player.avatar} version={player.avatarVersion} alt="" width={20} height={20} />
                     <CountryImage country={player.country} className="shrink-0" />
                     <span className="truncate">{player.name}</span>
                  </AutocompleteItem>
               )}
            </AutocompleteContent>
         </Autocomplete>
         {active && (
            <div className="mt-2 flex items-center justify-end gap-1.5">
               {replayPlayer?.hasReplay && (
                  <Button
                     type="button"
                     variant="muted"
                     size="sm"
                     aria-label={t('comments.addTimecode')}
                     title={t('comments.addTimecode')}
                     onClick={insertTimecode}
                  >
                     <Clock />
                     <span className="hidden @md:inline">{t('comments.addTimecode')}</span>
                  </Button>
               )}
               <span
                  className={cn(
                     'text-muted-foreground mr-auto text-xs tabular-nums',
                     content.length > MAX_LENGTH && 'text-destructive font-semibold'
                  )}
               >
                  {t('comments.charCount', { count: content.length, max: MAX_LENGTH })}
               </span>
               <Button type="button" variant="muted" size="sm" onClick={close} disabled={submission.isPending}>
                  {t('common.cancel')}
               </Button>
               <Button type="button" size="sm" className="relative cursor-pointer" disabled={!canSubmit} onClick={() => submission.mutate()}>
                  <span className={submission.isPending ? 'invisible' : undefined}>{submitLabel}</span>
                  {submission.isPending && <Loader2 className="absolute animate-spin" />}
               </Button>
            </div>
         )}
      </div>
   );
}
