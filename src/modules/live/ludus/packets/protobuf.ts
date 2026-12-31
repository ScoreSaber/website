import { create, fromBinary, toBinary } from '@bufbuild/protobuf';
import { Result } from 'better-result';

import {
   LiveChatMessageKind,
   LiveChatMessageRequestSchema,
   type LiveChatMessage
} from '@/modules/live/ludus/generated/proto/scoresaber/live/v1/chat_pb';
import { LudusCommandType, type PromptResponse, type ServerCommand } from '@/modules/live/ludus/generated/proto/scoresaber/live/v1/commands_pb';
import {
   LivePlayerPlatform,
   LudusClientType,
   LudusDownloadState,
   LudusPlayState,
   LudusReadyState
} from '@/modules/live/ludus/generated/proto/scoresaber/live/v1/common_pb';
import { LudusEnvelopeSchema, type LudusEnvelope as ProtoLudusEnvelope } from '@/modules/live/ludus/generated/proto/scoresaber/live/v1/ludus_pb';
import { ReplayStreamState } from '@/modules/live/ludus/generated/proto/scoresaber/live/v1/replay_stream_pb';
import { FollowRoomRequestSchema, LudusRoomContextType } from '@/modules/live/ludus/generated/proto/scoresaber/live/v1/room_actions_pb';
import type { LiveMatchRoomState, LiveRoomReplayState } from '@/modules/live/ludus/generated/proto/scoresaber/live/v1/room_state_pb';
import { ConnectRequestSchema, HeartbeatSchema } from '@/modules/live/ludus/generated/proto/scoresaber/live/v1/session_pb';

const protocolVersion = 1;

export type LudusClientKind = 'ORGANIZER' | 'SPECTATOR' | 'WEBSITE' | 'CASTER';
export type LudusRoomContext = 'CORE' | 'PUBLIC_PRESENCE' | 'TOURNAMENT';

export type LudusEnvelope =
   | { type: 'CONNECT_ACCEPTED'; heartbeatIntervalMs: number }
   | { type: 'RECONNECT_REQUESTED'; websocketUrl: string; retryAfterMs: number }
   | { type: 'ROOM_SNAPSHOT'; rooms: LudusRoomState[] }
   | { type: 'STREAM_SNAPSHOT'; rooms: LudusRoomState[]; scores: LudusReplayScore[] }
   | { type: 'START_MAP_COMMAND'; command: LudusStartMapCommand }
   | { type: 'RETURN_TO_MENU_COMMAND'; matchId: string }
   | { type: 'PROMPT_RESPONSE'; response: LudusPromptResponse }
   | { type: 'CHAT_MESSAGE'; message: LudusChatMessage }
   | { type: 'CHAT_SNAPSHOT'; matchId: string; messages: LudusChatMessage[] }
   | { type: 'ERROR'; message: string; retryable: boolean };

export type LudusRoomState = {
   matchId: string;
   roomId: string;
   playing: boolean;
   loadedSong: boolean;
   loadedSongHash: string;
   loadedSongName: string;
   viewerCount: number;
   playerIds: string[];
   playerStates: LudusRoomPlayerState[];
};

export type LudusStartMapCommand = {
   matchId: string;
   startTimeUnixMs: number;
   countdownMs: number;
   forceStart: boolean;
};

export type LudusRoomPlayerState = {
   playerId: string;
   playState: 'IDLE' | 'PAUSED' | 'PLAYING';
   downloadState: 'NONE' | 'DOWNLOADING' | 'DOWNLOADED' | 'ERROR';
   readyState: 'NOT_READY' | 'READY' | 'AFK';
   isBot: boolean;
   errorMessage: string;
};

export type LudusReplayScore = {
   matchId: string;
   playerId: string;
   streamState: 'STARTING' | 'LIVE' | 'DISCONNECTED' | 'RESUMING' | 'ENDED' | 'FAILED' | 'UNKNOWN';
   rank: number;
   score: number;
   accuracy: number | null;
   combo: number | null;
   notesMissed: number;
   songPositionMs: number;
   sourceStreamId: string;
   sourceSequence: string;
   sourceServerTimeUnixMs: number;
   sourceReceivedAtUnixMs: number;
};

export type LudusPromptResponse = {
   commandId: string;
   matchId: string;
   playerId: string;
   accepted: boolean;
   respondedAtUnixMs: number;
   promptMessage: string;
};

export type LudusChatMessage = {
   messageId: string;
   matchId: string;
   senderPlayerId: string;
   senderDisplayName: string;
   kind: 'CHAT' | 'LOG' | 'SYSTEM' | 'UNKNOWN';
   text: string;
   createdAtUnixMs: number;
   roomSequence: string;
};

const replayStreamStates = new Map<ReplayStreamState, LudusReplayScore['streamState']>([
   [ReplayStreamState.STARTING, 'STARTING'],
   [ReplayStreamState.STREAMING, 'LIVE'],
   [ReplayStreamState.DISCONNECTED, 'DISCONNECTED'],
   [ReplayStreamState.RESUMING, 'RESUMING'],
   [ReplayStreamState.ENDED, 'ENDED'],
   [ReplayStreamState.FAILED, 'FAILED']
]);

const playStates = new Map<LudusPlayState, LudusRoomPlayerState['playState']>([
   [LudusPlayState.IN_MENUS, 'IDLE'],
   [LudusPlayState.PAUSED, 'PAUSED'],
   [LudusPlayState.IN_GAME, 'PLAYING']
]);

const readyStates = new Map<LudusReadyState, LudusRoomPlayerState['readyState']>([
   [LudusReadyState.READY, 'READY'],
   [LudusReadyState.AFK, 'AFK']
]);

const downloadStates = new Map<LudusDownloadState, LudusRoomPlayerState['downloadState']>([
   [LudusDownloadState.DOWNLOADING, 'DOWNLOADING'],
   [LudusDownloadState.DOWNLOADED, 'DOWNLOADED'],
   [LudusDownloadState.ERROR, 'ERROR']
]);

const chatMessageKinds = new Map<LiveChatMessageKind, LudusChatMessage['kind']>([
   [LiveChatMessageKind.CHAT, 'CHAT'],
   [LiveChatMessageKind.LOG, 'LOG'],
   [LiveChatMessageKind.SYSTEM, 'SYSTEM']
]);

const clientTypes = {
   ORGANIZER: LudusClientType.ORGANIZER,
   SPECTATOR: LudusClientType.SPECTATOR,
   WEBSITE: LudusClientType.WEBSITE,
   CASTER: LudusClientType.CASTER
};

const roomContexts = {
   CORE: LudusRoomContextType.CORE,
   PUBLIC_PRESENCE: LudusRoomContextType.PUBLIC_PRESENCE,
   TOURNAMENT: LudusRoomContextType.TOURNAMENT
};

export function getLudusWebSocketUrl(baseUrl: string | null | undefined) {
   if (!baseUrl || !URL.canParse(baseUrl)) return null;

   const inputUrl = new URL(baseUrl);
   if (inputUrl.protocol === 'ws:' || inputUrl.protocol === 'wss:') {
      if (inputUrl.pathname === '/' || inputUrl.pathname === '') inputUrl.pathname = '/v1/connect';
      return inputUrl.toString();
   }

   const url = new URL('/v1/connect', inputUrl);
   if (url.protocol === 'https:') url.protocol = 'wss:';
   else if (url.protocol === 'http:') url.protocol = 'ws:';
   else return null;

   return url.toString();
}

export function encodeConnectEnvelope(input: {
   roomContext: LudusRoomContext;
   tournamentId?: string;
   authToken?: string;
   playerId?: string;
   clientType: LudusClientKind;
}) {
   return encodeLudusEnvelope({
      case: 'connectRequest',
      value: create(ConnectRequestSchema, {
         authToken: input.authToken,
         tournamentId: input.tournamentId,
         platform: LivePlayerPlatform.UNSPECIFIED,
         playerId: input.playerId,
         clientType: clientTypes[input.clientType],
         initialRoomContext: roomContexts[input.roomContext]
      })
   });
}

export function encodeHeartbeatEnvelope() {
   return encodeLudusEnvelope({ case: 'heartbeat', value: create(HeartbeatSchema, { lastReceivedSequence: 0n }) });
}

export function encodeFollowRoomEnvelope(matchId: string) {
   return encodeLudusEnvelope({ case: 'followRoomRequest', value: create(FollowRoomRequestSchema, { matchId }) });
}

export function encodeChatMessageEnvelope(input: { matchId: string; text: string; senderDisplayName?: string }) {
   return encodeLudusEnvelope({ case: 'chatMessageRequest', value: create(LiveChatMessageRequestSchema, input) });
}

export function decodeLudusEnvelope(bytes: ArrayBuffer): LudusEnvelope | null {
   const envelope = Result.unwrapOr(
      Result.try(() => fromBinary(LudusEnvelopeSchema, new Uint8Array(bytes))),
      null
   );
   const body = envelope?.body;

   switch (body?.case) {
      case 'connectAccepted':
         return { type: 'CONNECT_ACCEPTED', heartbeatIntervalMs: body.value.heartbeatIntervalMs };
      case 'reconnectRequested':
         return {
            type: 'RECONNECT_REQUESTED',
            websocketUrl: getLudusWebSocketUrl(body.value.websocketUrl) ?? body.value.websocketUrl,
            retryAfterMs: body.value.retryAfterMs
         };
      case 'serverCommand':
         return decodeServerCommand(body.value);
      case 'roomSnapshot':
         return { type: 'ROOM_SNAPSHOT', rooms: body.value.rooms.map(decodeRoomState) };
      case 'streamSnapshot': {
         const receivedAtUnixMs = Date.now();
         const rooms = body.value.rooms.flatMap((snapshot) => {
            if (!snapshot.room) return [];
            const room = decodeRoomState(snapshot.room);
            return [{ room, scores: snapshot.replayStates.map((state) => decodeReplayState(room.matchId, state, receivedAtUnixMs)) }];
         });
         return { type: 'STREAM_SNAPSHOT', rooms: rooms.map(({ room }) => room), scores: rooms.flatMap(({ scores }) => scores) };
      }
      case 'promptResponse':
         return { type: 'PROMPT_RESPONSE', response: decodePromptResponse(body.value) };
      case 'chatMessage':
         return { type: 'CHAT_MESSAGE', message: decodeChatMessage(body.value) };
      case 'chatSnapshot':
         return { type: 'CHAT_SNAPSHOT', matchId: body.value.matchId, messages: body.value.messages.map(decodeChatMessage) };
      case 'error':
         return { type: 'ERROR', message: body.value.message || body.value.code, retryable: body.value.retryable };
      default:
         return null;
   }
}

function decodeServerCommand(command: ServerCommand): LudusEnvelope | null {
   switch (command.type) {
      case LudusCommandType.START_MAP:
         return {
            type: 'START_MAP_COMMAND',
            command: {
               matchId: command.matchId,
               startTimeUnixMs: Number(command.startTimeUnixMs || BigInt(Date.now() + command.countdownMs)),
               countdownMs: command.countdownMs,
               forceStart: command.forceStart
            }
         };
      case LudusCommandType.RETURN_TO_MENU:
         return { type: 'RETURN_TO_MENU_COMMAND', matchId: command.matchId };
      default:
         return null;
   }
}

function encodeLudusEnvelope(body: ProtoLudusEnvelope['body']) {
   return toBinary(
      LudusEnvelopeSchema,
      create(LudusEnvelopeSchema, {
         protocolVersion,
         messageId: crypto.randomUUID(),
         clientTimeUnixMs: BigInt(Date.now()),
         body
      })
   );
}

function decodeRoomState(room: LiveMatchRoomState): LudusRoomState {
   const playerStates = room.playerStates.map((player) => ({
      playerId: player.playerId,
      playState: playStates.get(player.playState) ?? 'IDLE',
      downloadState: downloadStates.get(player.downloadState) ?? 'NONE',
      readyState: readyStates.get(player.readyState) ?? 'NOT_READY',
      isBot: player.isBot,
      errorMessage: player.errorMessage
   }));

   return {
      matchId: room.matchId,
      roomId: room.roomId,
      playing: playerStates.some((player) => player.playState === 'PLAYING'),
      loadedSong: room.loadedSong,
      loadedSongHash: room.loadedSongHash,
      loadedSongName: room.loadedSongName,
      viewerCount: room.viewerCount,
      playerIds: room.playerIds,
      playerStates
   };
}

function decodeReplayState(matchId: string, state: LiveRoomReplayState, receivedAtUnixMs: number): LudusReplayScore {
   return {
      matchId,
      playerId: state.playerId,
      streamState: replayStreamStates.get(state.streamState) ?? 'UNKNOWN',
      rank: state.rank,
      score: state.score,
      accuracy: state.accuracy ?? null,
      combo: state.combo ?? null,
      notesMissed: state.notesMissed,
      songPositionMs: Number(state.songTimeMs),
      sourceStreamId: state.streamId,
      sourceSequence: state.sequence.toString(),
      sourceServerTimeUnixMs: Number(state.serverTimeUnixMs),
      sourceReceivedAtUnixMs: receivedAtUnixMs
   };
}

function decodePromptResponse(response: PromptResponse): LudusPromptResponse {
   return {
      commandId: response.commandId,
      matchId: response.matchId,
      playerId: response.playerId,
      accepted: response.accepted,
      respondedAtUnixMs: Number(response.respondedAtUnixMs),
      promptMessage: response.promptMessage
   };
}

function decodeChatMessage(message: LiveChatMessage): LudusChatMessage {
   return {
      messageId: message.messageId,
      matchId: message.matchId,
      senderPlayerId: message.senderPlayerId,
      senderDisplayName: message.senderDisplayName,
      kind: chatMessageKinds.get(message.kind) ?? 'UNKNOWN',
      text: message.text,
      createdAtUnixMs: Number(message.createdAtUnixMs),
      roomSequence: message.roomSequence.toString()
   };
}
