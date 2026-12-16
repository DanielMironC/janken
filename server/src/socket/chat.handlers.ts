import { LIMITS } from '../../../shared/types.js';
import { fail, ok } from '../lib/errors.js';
import { chatSchema, sanitizeText } from '../lib/schemas.js';
import { roomOf, sessionOf, type Ctx, type Sock } from './context.js';

export function registerChat(ctx: Ctx, socket: Sock) {
  socket.on('chat:send', (raw, ack) => {
    const session = sessionOf(ctx, socket);
    if (!session) return fail(ack, 'NOT_LOGGED_IN');
    const parsed = chatSchema.safeParse(raw);
    if (!parsed.success) return fail(ack, 'INVALID_PAYLOAD');
    const room = roomOf(ctx, session);
    if (!room) return fail(ack, 'NOT_IN_ROOM');
    const text = sanitizeText(parsed.data.text);
    if (text.length < 1 || text.length > LIMITS.chatMax) return fail(ack, 'INVALID_PAYLOAD', 'El mensaje debe tener entre 1 y 200 caracteres.');
    if (!ctx.limiter.allow(`chat:${session.playerId}`, 5, 10_000)) return fail(ack, 'RATE_LIMITED');
    const err = room.chat(session.playerId, text);
    if (err) return fail(ack, err);
    ok(ack);
  });
}
