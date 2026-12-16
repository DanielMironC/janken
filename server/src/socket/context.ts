import type { Server, Socket } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents } from '../../../shared/types.js';
import type { RoomManager } from '../services/roomManager.js';
import type { RateLimiter } from '../services/rateLimiter.js';
import type { Session, SessionStore } from '../services/sessionStore.js';
import type { Room } from '../domain/room.js';

export interface SocketData {
  token?: string;
}

export type IO = Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;
export type Sock = Socket<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;

export interface Ctx {
  io: IO;
  sessions: SessionStore;
  rooms: RoomManager;
  limiter: RateLimiter;
}

export const roomChannel = (code: string) => `room:${code}`;
export const LOBBY_CHANNEL = 'lobby';

export function sessionOf(ctx: Ctx, socket: Sock): Session | null {
  const token = socket.data.token;
  if (!token) return null;
  const s = ctx.sessions.get(token);
  return s && s.socketId === socket.id ? s : null;
}

export function roomOf(ctx: Ctx, session: Session): Room | null {
  if (!session.roomCode) return null;
  return ctx.rooms.get(session.roomCode) ?? null;
}
