import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import cors from 'cors';
import express from 'express';
import { Server } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents } from '../../shared/types.js';
import { loadConfig, type AppConfig } from './config.js';
import { log } from './lib/log.js';
import type { RoomSink } from './domain/room.js';
import { RateLimiter } from './services/rateLimiter.js';
import { RoomManager } from './services/roomManager.js';
import { SessionStore } from './services/sessionStore.js';
import { LOBBY_CHANNEL, roomChannel, type Ctx, type IO, type SocketData } from './socket/context.js';
import { registerSocketHandlers } from './socket/index.js';

export function createApp(config: AppConfig = loadConfig()) {
  const app = express();
  app.use(cors({ origin: config.clientOrigins }));
  app.get('/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  const httpServer = createServer(app);
  const io: IO = new Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>(httpServer, {
    cors: { origin: config.clientOrigins },
    maxHttpBufferSize: 10_000, // los payloads son diminutos
  });

  const sessions = new SessionStore();
  const limiter = new RateLimiter();

  const makeSink = (code: string, manager: RoomManager): RoomSink => {
    const ch = roomChannel(code);
    return {
      state: (s) => io.to(ch).emit('room:state', s),
      roundStart: (p) => io.to(ch).emit('game:roundStart', p),
      opponentMoved: (p) => io.to(ch).emit('game:opponentMoved', p),
      roundResult: (p) => io.to(ch).emit('game:roundResult', p),
      gameOver: (p) => io.to(ch).emit('game:over', p),
      chat: (m) => io.to(ch).emit('chat:message', m),
      closing: (p) => io.to(ch).emit('room:closing', p),
      playerStatus: (p) => io.to(ch).emit('player:status', p),
      playerRemoved: (id) => {
        const s = sessions.getByPlayer(id);
        if (!s) return;
        s.roomCode = undefined;
        if (s.socketId) io.sockets.sockets.get(s.socketId)?.leave(ch);
      },
      changed: () => manager.lobbyChanged(),
      close: (reason) => {
        const room = manager.get(code);
        log('room closing', { code, reason });
        io.to(ch).emit('room:closed', { reason });
        for (const p of room?.players ?? []) {
          const s = sessions.getByPlayer(p.id);
          if (s) s.roomCode = undefined;
        }
        io.in(ch).socketsLeave(ch);
        manager.remove(code);
      },
      empty: () => manager.remove(code),
    };
  };

  const rooms: RoomManager = new RoomManager(config.timing, makeSink, () =>
    io.to(LOBBY_CHANNEL).emit('lobby:update', { rooms: rooms.summaries() }),
  );

  const ctx: Ctx = { io, sessions, rooms, limiter };
  registerSocketHandlers(ctx, io);

  // Producción: servir el build del cliente desde el mismo proceso (opcional)
  if (config.staticDir && existsSync(config.staticDir)) {
    app.use(express.static(config.staticDir));
    app.get('*', (_req, res) => res.sendFile(join(config.staticDir!, 'index.html')));
  }

  async function close() {
    rooms.shutdown();
    sessions.stop();
    await io.close();
  }

  return { app, httpServer, io, ctx, close };
}
