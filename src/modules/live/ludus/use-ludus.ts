'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { Result } from 'better-result';
import { z } from 'zod';

import { env } from '@/env';
import {
   decodeLudusEnvelope,
   encodeChatMessageEnvelope,
   encodeConnectEnvelope,
   encodeFollowRoomEnvelope,
   encodeHeartbeatEnvelope,
   getLudusWebSocketUrl,
   type LudusClientKind,
   type LudusRoomContext
} from '@/modules/live/ludus/packets/protobuf';
import { createLudusState, reduceLudusEnvelope, type LudusState } from '@/modules/live/ludus/packets/state';

export type { LudusState } from '@/modules/live/ludus/packets/state';

type LudusBytes = Uint8Array<ArrayBuffer>;

const socketErrorDelayMs = 750;
const reconnectDelaysMs = [250, 500, 1000, 2000, 5000, 10000];

const ludusBrowserSessionSchema = z.object({
   authToken: z.string(),
   playerId: z.string()
});

export function useLudus({
   enabled,
   ludusBaseUrl,
   roomContext,
   tournamentId,
   clientType,
   targetMatchId
}: {
   enabled: boolean;
   ludusBaseUrl: string | null | undefined;
   roomContext: LudusRoomContext;
   tournamentId?: string;
   clientType: LudusClientKind;
   targetMatchId?: string;
}) {
   const websocketUrl = getLudusWebSocketUrl(ludusBaseUrl);
   const [state, setState] = useState<LudusState>(() => createLudusState('idle'));
   const [canSendChat, setCanSendChat] = useState(false);
   const sendRef = useRef<((bytes: LudusBytes) => boolean) | null>(null);

   const sendChatMessage = useCallback(
      (matchId: string, text: string, senderDisplayName?: string) =>
         sendRef.current?.(encodeChatMessageEnvelope({ matchId, text, senderDisplayName })) ?? false,
      []
   );

   useEffect(() => {
      if (!enabled) {
         setState(createLudusState('idle'));
         return;
      }

      if (!websocketUrl) {
         setState(createLudusState('error', { kind: 'not-configured' }));
         return;
      }

      let url = websocketUrl;
      let socket: WebSocket | null = null;
      let heartbeatId: number | undefined;
      let socketErrorId: number | undefined;
      let reconnectId: number | undefined;
      let reconnectAttempt = 0;
      let disposed = false;

      function clearSocketError() {
         window.clearTimeout(socketErrorId);
         socketErrorId = undefined;
      }

      function dropSocket() {
         window.clearInterval(heartbeatId);
         clearSocketError();
         setCanSendChat(false);
         const current = socket;
         socket = null;
         current?.close();
      }

      function scheduleReconnect(delayMs?: number) {
         if (disposed || reconnectId !== undefined) return;

         dropSocket();
         setState((current) => ({ ...current, status: 'connecting' }));
         reconnectId = window.setTimeout(
            () => {
               reconnectId = undefined;
               void connect();
            },
            delayMs ?? reconnectDelaysMs[Math.min(reconnectAttempt++, reconnectDelaysMs.length - 1)]
         );
      }

      function send(bytes: LudusBytes) {
         const current = socket;
         if (current?.readyState !== WebSocket.OPEN || Result.isError(Result.try(() => current.send(bytes)))) {
            scheduleReconnect();
            return false;
         }
         return true;
      }

      async function connect() {
         const session = await fetchLudusBrowserSession(
            roomContext === 'TOURNAMENT' && tournamentId ? { tournamentId, clientType, targetMatchId } : null
         );
         if (disposed) return;

         dropSocket();
         const created = Result.try(() => new WebSocket(url));
         if (Result.isError(created)) {
            scheduleReconnect();
            return;
         }

         const current = created.value;
         current.binaryType = 'arraybuffer';
         socket = current;

         current.onopen = () => {
            if (socket !== current) return;
            reconnectAttempt = 0;
            clearSocketError();
            setCanSendChat(true);
            setState((prev) => ({ ...prev, status: 'connecting', error: null }));
            send(encodeConnectEnvelope({ tournamentId, roomContext, clientType, authToken: session?.authToken, playerId: session?.playerId }));
            if (targetMatchId) send(encodeFollowRoomEnvelope(targetMatchId));
         };

         current.onmessage = (event) => {
            if (socket !== current || !(event.data instanceof ArrayBuffer)) return;
            const envelope = decodeLudusEnvelope(event.data);
            if (!envelope) return;

            if (envelope.type === 'RECONNECT_REQUESTED') {
               url = envelope.websocketUrl;
               window.clearTimeout(reconnectId);
               reconnectId = undefined;
               setState(createLudusState('connecting'));
               scheduleReconnect(envelope.retryAfterMs);
               return;
            }

            if (envelope.type === 'CONNECT_ACCEPTED') {
               clearSocketError();
               window.clearInterval(heartbeatId);
               heartbeatId = window.setInterval(() => send(encodeHeartbeatEnvelope()), Math.max(1000, envelope.heartbeatIntervalMs || 10000));
            }

            setState((prev) => reduceLudusEnvelope(prev, envelope));
         };

         current.onerror = () => {
            if (socket !== current || socketErrorId !== undefined) return;
            socketErrorId = window.setTimeout(() => {
               if (socket !== current || current.readyState === WebSocket.OPEN) return;
               setState((prev) => ({ ...prev, status: 'connecting', error: { kind: 'socket-error' } }));
            }, socketErrorDelayMs);
         };

         current.onclose = () => {
            if (socket === current) scheduleReconnect();
         };
      }

      sendRef.current = send;
      setState(createLudusState('connecting'));
      void connect();

      return () => {
         disposed = true;
         window.clearTimeout(reconnectId);
         dropSocket();
         sendRef.current = null;
      };
   }, [clientType, enabled, roomContext, targetMatchId, tournamentId, websocketUrl]);

   return useMemo(() => ({ ...state, canSendChat, sendChatMessage }), [canSendChat, sendChatMessage, state]);
}

async function fetchLudusBrowserSession(scope: { tournamentId: string; clientType: LudusClientKind; targetMatchId?: string } | null) {
   const result = await Result.tryPromise(async () => {
      const response = await fetch(new URL('/api/v2/live/ludus/session', env.NEXT_PUBLIC_API_URL), {
         method: 'POST',
         credentials: 'include',
         ...(scope && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(scope) })
      });
      return response.ok ? ludusBrowserSessionSchema.parse(await response.json()) : null;
   });

   return Result.unwrapOr(result, null);
}
