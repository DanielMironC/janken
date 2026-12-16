import { fail, ok } from '../lib/errors.js';
import { LOBBY_CHANNEL, sessionOf, type Ctx, type Sock } from './context.js';

export function registerLobby(ctx: Ctx, socket: Sock) {
  socket.on('lobby:subscribe', (ack) => {
    if (!sessionOf(ctx, socket)) return fail(ack, 'NOT_LOGGED_IN');
    socket.join(LOBBY_CHANNEL);
    ok(ack, { rooms: ctx.rooms.summaries() });
  });

  socket.on('lobby:unsubscribe', () => {
    socket.leave(LOBBY_CHANNEL);
  });
}
