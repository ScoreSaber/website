import type {
   LudusChatMessage,
   LudusEnvelope,
   LudusPromptResponse,
   LudusReplayScore,
   LudusRoomState,
   LudusStartMapCommand
} from '@/modules/live/ludus/packets/protobuf';

export type LudusError = { kind: 'not-configured' } | { kind: 'socket-error' } | { kind: 'server'; message: string };

export type LudusState = {
   status: 'idle' | 'connecting' | 'connected' | 'error';
   error: LudusError | null;
   rooms: LudusRoomState[];
   scores: LudusReplayScore[];
   roomCountdowns: LudusStartMapCommand[];
   promptResponses: LudusPromptResponse[];
   chatMessages: LudusChatMessage[];
};

const maxChatMessages = 500;
const activeStreamStates = new Set<LudusReplayScore['streamState']>(['STARTING', 'LIVE', 'DISCONNECTED', 'RESUMING']);

export function createLudusState(status: LudusState['status'], error: LudusError | null = null): LudusState {
   return { status, error, rooms: [], scores: [], roomCountdowns: [], promptResponses: [], chatMessages: [] };
}

export function reduceLudusEnvelope(state: LudusState, envelope: LudusEnvelope): LudusState {
   switch (envelope.type) {
      case 'CONNECT_ACCEPTED':
         return { ...state, status: 'connected', error: null };
      case 'RECONNECT_REQUESTED':
         return state;
      case 'ROOM_SNAPSHOT':
         return { ...state, rooms: envelope.rooms, scores: pruneScoresForRooms(state.scores, envelope.rooms) };
      case 'STREAM_SNAPSHOT':
         return { ...state, rooms: envelope.rooms, scores: envelope.scores.filter((score) => activeStreamStates.has(score.streamState)) };
      case 'START_MAP_COMMAND': {
         const { command } = envelope;
         const otherCountdowns = state.roomCountdowns.filter((countdown) => countdown.matchId !== command.matchId);
         const startsLater = !command.forceStart && command.countdownMs > 0 && command.startTimeUnixMs > Date.now();
         return { ...state, roomCountdowns: startsLater ? [command, ...otherCountdowns] : otherCountdowns };
      }
      case 'RETURN_TO_MENU_COMMAND':
         return {
            ...state,
            scores: state.scores.filter((score) => score.matchId !== envelope.matchId),
            roomCountdowns: state.roomCountdowns.filter((countdown) => countdown.matchId !== envelope.matchId)
         };
      case 'PROMPT_RESPONSE': {
         const { response } = envelope;
         const others = state.promptResponses.filter(
            (item) => item.commandId !== response.commandId || item.playerId !== response.playerId || item.matchId !== response.matchId
         );
         return { ...state, promptResponses: [response, ...others] };
      }
      case 'CHAT_MESSAGE':
         return { ...state, chatMessages: appendChatMessage(state.chatMessages, envelope.message) };
      case 'CHAT_SNAPSHOT': {
         const otherRooms = state.chatMessages.filter((message) => message.matchId !== envelope.matchId);
         const seen = new Set<string>();
         const roomMessages = envelope.messages.filter((message) => {
            const key = chatMessageKey(message);
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
         });
         return { ...state, chatMessages: [...otherRooms, ...roomMessages.toSorted(compareChatSequence)] };
      }
      case 'ERROR':
         return {
            ...state,
            status: envelope.retryable ? state.status : 'error',
            error: { kind: 'server', message: envelope.message }
         };
   }
}

export function chatMessageKey(message: LudusChatMessage) {
   return message.messageId || `${message.matchId}:${message.roomSequence}`;
}

function pruneScoresForRooms(scores: LudusReplayScore[], rooms: LudusRoomState[]) {
   const roomsByMatchId = new Map(rooms.map((room) => [room.matchId, room]));

   return scores.filter((score) => {
      const room = roomsByMatchId.get(score.matchId);
      return !room || room.playerStates.some((player) => player.playerId === score.playerId && player.playState === 'PLAYING');
   });
}

function appendChatMessage(messages: LudusChatMessage[], message: LudusChatMessage) {
   const key = chatMessageKey(message);
   const existingIndex = messages.findIndex((item) => chatMessageKey(item) === key);
   if (existingIndex >= 0) return messages.with(existingIndex, message);

   return [...messages, message].toSorted(compareChatSequence).slice(-maxChatMessages);
}

function compareChatSequence(left: LudusChatMessage, right: LudusChatMessage) {
   const diff = BigInt(left.roomSequence || '0') - BigInt(right.roomSequence || '0');
   return diff < 0n ? -1 : diff > 0n ? 1 : 0;
}
