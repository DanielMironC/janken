import { LIMITS } from '../../../shared/types.js';
import { fail, ok } from '../lib/errors.js';
import { loginSchema, sanitizeText } from '../lib/schemas.js';
import { roomChannel, roomOf, type Ctx, type Sock } from './context.js';

export function registerSession(ctx: Ctx, socket: Sock) {
  socket.on('guest:login', (raw, ack) => {
    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) return fail(ack, 'INVALID_PAYLOAD');
    const { token, name, color } = parsed.data;

    let session;
    if (token) {
      session = ctx.sessions.get(token);
      if (!session) return fail(ack, 'SESSION_EXPIRED');
    } else {
      // Un socket ya autenticado no crea una segunda sesión
      if (socket.data.token) {
        const existing = ctx.sessions.get(socket.data.token);
        if (existing && existing.socketId === socket.id) session = existing;
      }
      if (!session) {
        const clean = sanitizeText(name ?? '');
        if (clean.length < LIMITS.nameMin || clean.length > LIMITS.nameMax) return fail(ack, 'NAME_INVALID');
        if (!color) return fail(ack, 'INVALID_PAYLOAD');
        session = ctx.sessions.create(clean, color.toLowerCase());
      }
    }

    // El socket nuevo reemplaza al anterior de la misma sesión (BE-30)
    const previous = session.socketId;
    session.socketId = socket.id;
    session.lastSeen = Date.now();
    socket.data.token = session.token;
    if (previous && previous !== socket.id) ctx.io.sockets.sockets.get(previous)?.disconnect(true);

    const room = roomOf(ctx, session);
    if (!room) session.roomCode = undefined;
    else socket.join(roomChannel(room.code));

    ok(ack, {
      token: session.token,
      player: ctx.sessions.toPlayer(session),
      serverTime: Date.now(),
      ...(room ? { room: room.toState(), chat: room.chatLog } : {}),
    });
    // Tras responder: marcar como conectado (emite room:state a la sala)
    if (room) room.setConnected(session.playerId, true);
  });

  socket.on('disconnect', () => {
    const token = socket.data.token;
    const session = token ? ctx.sessions.get(token) : undefined;
    // Si otro socket ya tomó la sesión, este cierre no cuenta como desconexión
    if (!session || session.socketId !== socket.id) return;
    session.socketId = null;
    session.lastSeen = Date.now();
    roomOf(ctx, session)?.setConnected(session.playerId, false);
  });
}
