import type {
  Ack,
  ChatMessage,
  LoginOk,
  LoginPayload,
  Move,
  RoomConfig,
  RoomState,
  RoomSummary,
} from '../../../shared/types';
import { socket } from './socket';

const TIMEOUT_MS = 6000;

const TIMEOUT: Ack<never> = {
  ok: false,
  code: 'INVALID_PAYLOAD',
  message: 'El servidor no respondió. Revisa tu conexión.',
};

/** emit con ack y tiempo límite; nunca lanza. */
function request<T extends object = object>(event: string, ...args: unknown[]): Promise<Ack<T>> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(TIMEOUT as Ack<T>), TIMEOUT_MS);
    (socket as unknown as { emit: (...a: unknown[]) => void }).emit(event, ...args, (r: Ack<T>) => {
      clearTimeout(timer);
      resolve(r);
    });
  });
}

type RoomAck = { room: RoomState; chat: ChatMessage[] };

export const api = {
  login: (p: LoginPayload) => request<LoginOk>('guest:login', p),
  subscribeLobby: () => request<{ rooms: RoomSummary[] }>('lobby:subscribe'),
  unsubscribeLobby: () => socket.emit('lobby:unsubscribe'),
  createRoom: (config: RoomConfig) => request<RoomAck>('room:create', { config }),
  joinRoom: (code: string, color?: string) => request<RoomAck>('room:join', { code, color }),
  leaveRoom: () => request('room:leave'),
  move: (move: Move) => request('game:move', { move }),
  rematch: () => request('game:rematch'),
  chat: (text: string) => request('chat:send', { text }),
};
