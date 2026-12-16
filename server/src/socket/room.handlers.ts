import { fail, ok } from '../lib/errors.js';
import { createRoomSchema, joinRoomSchema, sanitizeText } from '../lib/schemas.js';
import { LIMITS } from '../../../shared/types.js';
import { roomChannel, roomOf, sessionOf, type Ctx, type Sock } from './context.js';
import type { Room } from '../domain/room.js';
import type { Session } from '../services/sessionStore.js';

function enter(ctx: Ctx, socket: Sock, session: Session, room: Room, color?: string) {
  const player = room.admit({ id: session.playerId, name: session.name, color: color ?? session.color });
  if (typeof player === 'string') return player;
  session.roomCode = room.code;
  if (color) session.color = color.toLowerCase();
  // Unir el socket al canal ANTES de agregar, para recibir los eventos de arranque
  socket.join(roomChannel(room.code));
  room.addPlayer(player);
  return null;
}

export function registerRoom(ctx: Ctx, socket: Sock) {
  socket.on('room:create', (raw, ack) => {
    const session = sessionOf(ctx, socket);
    if (!session) return fail(ack, 'NOT_LOGGED_IN');
    if (session.roomCode && roomOf(ctx, session)) return fail(ack, 'ALREADY_IN_ROOM');
    const parsed = createRoomSchema.safeParse(raw);
    if (!parsed.success) return fail(ack, 'INVALID_PAYLOAD');
    const name = sanitizeText(parsed.data.config.name);
    if (name.length < LIMITS.roomNameMin || name.length > LIMITS.roomNameMax) {
      return fail(ack, 'INVALID_PAYLOAD', `El nombre de la sala debe tener entre ${LIMITS.roomNameMin} y ${LIMITS.roomNameMax} caracteres.`);
    }
    const room = ctx.rooms.create({ ...parsed.data.config, name }, session.name);
    const err = enter(ctx, socket, session, room);
    if (err) {
      ctx.rooms.remove(room.code);
      return fail(ack, err);
    }
    ctx.rooms.lobbyChanged();
    ok(ack, { room: room.toState(), chat: room.chatLog });
  });

  socket.on('room:join', (raw, ack) => {
    const session = sessionOf(ctx, socket);
    if (!session) return fail(ack, 'NOT_LOGGED_IN');
    if (session.roomCode && roomOf(ctx, session)) return fail(ack, 'ALREADY_IN_ROOM');
    const parsed = joinRoomSchema.safeParse(raw);
    if (!parsed.success) return fail(ack, 'INVALID_PAYLOAD');
    const room = ctx.rooms.get(parsed.data.code);
    if (!room) return fail(ack, 'ROOM_NOT_FOUND');
    const err = enter(ctx, socket, session, room, parsed.data.color);
    if (err) return fail(ack, err);
    ok(ack, { room: room.toState(), chat: room.chatLog });
  });

  socket.on('room:leave', (ack) => {
    const session = sessionOf(ctx, socket);
    if (!session) return fail(ack, 'NOT_LOGGED_IN');
    const room = roomOf(ctx, session);
    if (!room) return fail(ack, 'NOT_IN_ROOM');
    room.removePlayer(session.playerId, 'leave');
    ok(ack);
  });
}
