import type { Ctx, IO } from './context.js';
import { registerSession } from './session.handlers.js';
import { registerLobby } from './lobby.handlers.js';
import { registerRoom } from './room.handlers.js';
import { registerGame } from './game.handlers.js';
import { registerChat } from './chat.handlers.js';

const MAX_EVENTS_PER_SECOND = 30;

export function registerSocketHandlers(ctx: Ctx, io: IO) {
  io.on('connection', (socket) => {
    // Límite general por socket: ante abuso, se desconecta
    socket.use((_packet, next) => {
      if (!ctx.limiter.allow(`sock:${socket.id}`, MAX_EVENTS_PER_SECOND, 1000)) {
        socket.disconnect(true);
        return;
      }
      next();
    });
    socket.on('disconnect', () => ctx.limiter.forget(`sock:${socket.id}`));

    registerSession(ctx, socket);
    registerLobby(ctx, socket);
    registerRoom(ctx, socket);
    registerGame(ctx, socket);
    registerChat(ctx, socket);
  });
}
