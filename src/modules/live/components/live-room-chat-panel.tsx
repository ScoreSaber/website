'use client';

import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';

import { useQueries } from '@tanstack/react-query';
import { MessageSquare, Send } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';

import type { LudusChatMessage } from '@/modules/live/ludus/packets/protobuf';
import { chatMessageKey } from '@/modules/live/ludus/packets/state';
import { api } from '@/shared/api/ApiInstance';
import { cn } from '@/shared/format/helpers';
import { optionalApiData } from '@/shared/result/api';

type ResolvedNames = Record<string, string | null>;

export function LiveRoomChatSheet({
   open,
   onOpenChangeAction,
   messages,
   disabled,
   onSendAction
}: {
   open: boolean;
   onOpenChangeAction: (open: boolean) => void;
   messages: LudusChatMessage[];
   disabled: boolean;
   onSendAction: (message: string) => boolean;
}) {
   const t = useTranslations('live');

   return (
      <Sheet open={open} onOpenChange={onOpenChangeAction}>
         <SheetTrigger render={<Button type="button" variant="secondary" size="icon-sm" className="self-center" title={t('roomChatAndLog')} />}>
            <MessageSquare data-icon />
            <span className="sr-only">{t('roomChatAndLog')}</span>
         </SheetTrigger>
         <SheetContent side="right" overlay="transparent" className="w-[min(100vw,28rem)] overflow-hidden sm:max-w-md">
            <SheetHeader>
               <SheetTitle>{t('roomChatAndLog')}</SheetTitle>
            </SheetHeader>
            <RoomChat messages={messages} disabled={disabled} onSendAction={onSendAction} />
         </SheetContent>
      </Sheet>
   );
}

function RoomChat({
   messages,
   disabled,
   onSendAction
}: {
   messages: LudusChatMessage[];
   disabled: boolean;
   onSendAction: (message: string) => boolean;
}) {
   const t = useTranslations('live');
   const [draft, setDraft] = useState('');
   const scrollTargetRef = useRef<HTMLDivElement | null>(null);
   const playerIds = useMemo(
      () => [...new Set(messages.flatMap((message) => [message.senderPlayerId, rawPlayerRoomLogId(message.text) ?? ''].filter((id) => id !== '')))],
      [messages]
   );
   const mapHashes = useMemo(() => [...new Set(messages.flatMap((message) => rawLoadedMapLogHash(message.text) ?? []))], [messages]);
   const playerNames = useQueries({
      queries: playerIds.map((id) => ({
         queryKey: ['live-chat-player-name', id],
         queryFn: async () => {
            const player = await optionalApiData(api.player.playerControllerGetPlayer({ id }));
            return cleanDisplayName(player?.name || player?.playerNameInGame);
         },
         staleTime: Infinity
      })),
      combine: (results): ResolvedNames => Object.fromEntries(results.map((result, index) => [playerIds[index], result.data ?? null]))
   });
   const mapNames = useQueries({
      queries: mapHashes.map((hash) => ({
         queryKey: ['live-chat-map-name', hash],
         queryFn: async () => {
            const map = await optionalApiData(api.map.mapControllerGetMapByHash({ hash }));
            return map ? (map.songAuthorName ? `${map.songName} by ${map.songAuthorName}` : map.songName) : null;
         },
         staleTime: Infinity
      })),
      combine: (results): ResolvedNames => Object.fromEntries(results.map((result, index) => [mapHashes[index], result.data ?? null]))
   });

   useEffect(() => {
      scrollTargetRef.current?.scrollIntoView({ block: 'end' });
   }, [messages.length]);

   function submitMessage(event: FormEvent<HTMLFormElement>) {
      event.preventDefault();
      const message = draft.trim();
      if (message && onSendAction(message)) setDraft('');
   }

   return (
      <div className="flex min-h-[28rem] min-w-0 flex-1 flex-col gap-3 px-4 pb-4">
         <ScrollArea className="min-h-0 flex-1">
            <div className="flex min-h-full flex-col gap-2 pr-3">
               {messages.length === 0 ? (
                  <div className="text-muted-foreground flex min-h-[18rem] items-center justify-center text-center text-sm">{t('roomChatEmpty')}</div>
               ) : (
                  messages.map((message) => (
                     <article key={chatMessageKey(message)} className="flex min-w-0 flex-col gap-1 py-1.5">
                        <div className="flex min-w-0 items-center gap-2">
                           <span className="text-muted-foreground text-2xs shrink-0 tabular-nums">{formatChatTime(message.createdAtUnixMs)}</span>
                           {message.kind !== 'CHAT' ? (
                              <Badge variant="outline" size="sm" className="h-5">
                                 {message.kind === 'LOG' ? t('roomChatLogBadge') : t('roomChatSystemBadge')}
                              </Badge>
                           ) : (
                              <span className="text-foreground min-w-0 truncate text-xs font-semibold">
                                 {displayChatSender(message, playerNames, t('roomChatUnknownSender'))}
                              </span>
                           )}
                        </div>
                        <p className={cn('min-w-0 text-sm leading-relaxed break-words', message.kind !== 'CHAT' && 'text-muted-foreground')}>
                           {displayChatMessageText(message, playerNames, mapNames)}
                        </p>
                     </article>
                  ))
               )}
               <div ref={scrollTargetRef} />
            </div>
         </ScrollArea>
         <form className="grid w-full grid-cols-[minmax(0,1fr)_auto] gap-2 border-t pt-3" onSubmit={submitMessage}>
            <Input
               value={draft}
               onChange={(event) => setDraft(event.target.value)}
               placeholder={t('roomChatPlaceholder')}
               disabled={disabled}
               maxLength={500}
            />
            <Button type="submit" size="icon" disabled={disabled || draft.trim().length === 0} title={t('roomChatSend')}>
               <Send data-icon />
               <span className="sr-only">{t('roomChatSend')}</span>
            </Button>
         </form>
      </div>
   );
}

function formatChatTime(createdAtUnixMs: number) {
   if (!createdAtUnixMs) return '--:--';
   return new Date(createdAtUnixMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

const rawPlayerRoomLogPattern = /^(\d{15,20}) (joined|left) the room$/;
const namedPlayerRoomLogPattern = /^(.+) (joined|left) the room$/s;
const rawLoadedMapLogPattern = /^Loaded map\s+([A-Fa-f0-9]{40})(.*)$/s;
const displayMarkupTagPattern = /<[^>\r\n]{1,128}>/g;

function displayChatMessageText(message: LudusChatMessage, playerNames: ResolvedNames, mapNames: ResolvedNames) {
   if (message.kind === 'CHAT') return message.text;

   const playerLog = message.text.match(rawPlayerRoomLogPattern);
   if (playerLog) {
      return `${displayLogPlayerName(message, playerNames, '', playerLog[1])} ${playerLog[2]} the room`;
   }

   const namedPlayerLog = message.text.match(namedPlayerRoomLogPattern);
   if (namedPlayerLog) {
      return `${displayLogPlayerName(message, playerNames, namedPlayerLog[1])} ${namedPlayerLog[2]} the room`;
   }

   const mapLog = message.text.match(rawLoadedMapLogPattern);
   if (mapLog) {
      return `Loaded ${mapNames[mapLog[1].toUpperCase()] || 'map'}${mapLogSuffix(mapLog[2])}`;
   }

   return stripDisplayMarkup(message.text);
}

function displayChatSender(message: LudusChatMessage, playerNames: ResolvedNames, unknownSender: string) {
   const senderName = cleanDisplayName(message.senderDisplayName);
   if (senderName && senderName !== 'Player') return senderName;
   if (message.senderPlayerId) return playerNames[message.senderPlayerId] || 'Loading player';
   return unknownSender;
}

function displayLogPlayerName(message: LudusChatMessage, playerNames: ResolvedNames, fallbackName: string, fallbackPlayerId?: string) {
   const senderName = cleanDisplayName(message.senderDisplayName);
   if (senderName && senderName !== 'Ludus' && senderName !== 'Player') return senderName;

   const playerId = fallbackPlayerId || message.senderPlayerId;
   if (playerId) return playerNames[playerId] || 'Loading player';

   const fallback = cleanDisplayName(fallbackName);
   if (fallback && fallback !== 'Player') return fallback;
   return 'Unknown player';
}

function rawPlayerRoomLogId(text: string) {
   return text.match(rawPlayerRoomLogPattern)?.[1] ?? null;
}

function rawLoadedMapLogHash(text: string) {
   return text.match(rawLoadedMapLogPattern)?.[1]?.toUpperCase() ?? null;
}

function mapLogSuffix(value: string | undefined) {
   const suffix = value?.replace(/\s+/g, ' ').trim();
   return suffix ? ` ${suffix}` : '';
}

function cleanDisplayName(value: string | null | undefined) {
   const name = stripDisplayMarkup(value).replace(/\s+/g, ' ').trim();
   return name || null;
}

function stripDisplayMarkup(value: string | null | undefined) {
   return (value ?? '').replace(displayMarkupTagPattern, '');
}
