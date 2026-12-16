import { fail, ok } from '../lib/errors.js';
import { moveSchema } from '../lib/schemas.js';
import { roomOf, sessionOf, type Ctx, type Sock } from './context.js';

export function registerGame(ctx: Ctx, socket: Sock) {
  socket.on('game:move', (raw, ack) => {
    const session = sessionOf(ctx, socket);
    if (!session) return fail(ack, 'NOT_LOGGED_IN');
    const parsed = moveSchema.safeParse(raw);
    if (!parsed.success) return fail(ack, 'INVALID_PAYLOAD');
    const room = roomOf(ctx, session);
    if (!room) return fail(ack, 'NOT_IN_ROOM');
    const err = room.move(session.playerId, parsed.data.move);
    if (err) return fail(ack, err);
    ok(ack);
  });

  socket.on('game:rematch', (ack) => {
    const session = sessionOf(ctx, socket);
    if (!session) return fail(ack, 'NOT_LOGGED_IN');
    const room = roomOf(ctx, session);
    if (!room) return fail(ack, 'NOT_IN_ROOM');
    const err = room.rematch(session.playerId);
    if (err) return fail(ack, err);
    ok(ack);
  });
}
