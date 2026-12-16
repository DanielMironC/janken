import type { AddressInfo } from 'node:net';
import { io as connect, type Socket } from 'socket.io-client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Ack, ClientToServerEvents, LoginOk, RoomState, ServerToClientEvents } from '../../shared/types.js';
import { createApp } from '../src/app.js';
import { makeTiming } from '../src/config.js';

type C = Socket<ServerToClientEvents, ClientToServerEvents>;

let app: ReturnType<typeof createApp>;
let url: string;
const sockets: C[] = [];

beforeAll(async () => {
  // Tiempos al 2 %: countdown 60 ms, pausa 50 ms, inactividad 3,6 s, gracia 600 ms
  app = createApp({ port: 0, clientOrigins: ['*'], timing: makeTiming(0.02) });
  await new Promise<void>((r) => app.httpServer.listen(0, r));
  url = `http://localhost:${(app.httpServer.address() as AddressInfo).port}`;
});

afterAll(async () => {
  sockets.forEach((s) => s.disconnect());
  await app.close();
  app.httpServer.close();
});

const emit = <T>(s: C, ev: string, ...args: unknown[]) =>
  new Promise<T>((resolve) => (s as any).emit(ev, ...args, resolve));

const once = <T>(s: C, ev: string, timeout = 3000) =>
  new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`timeout esperando ${ev}`)), timeout);
    (s as any).once(ev, (p: T) => { clearTimeout(t); resolve(p); });
  });

async function client(name: string, color: string) {
  const s: C = connect(url, { transports: ['websocket'], forceNew: true });
  sockets.push(s);
  await once(s, 'connect');
  const r = await emit<Ack<LoginOk>>(s, 'guest:login', { name, color });
  if (!r.ok) throw new Error(r.code);
  return { s, token: r.token, id: r.player.id };
}

const cfg = { name: 'Sala test', rounds: 1 as const, turnSeconds: 5 };

describe('flujo completo', () => {
  it('login inválido se rechaza', async () => {
    const s: C = connect(url, { transports: ['websocket'], forceNew: true });
    sockets.push(s);
    await once(s, 'connect');
    expect(await emit<Ack>(s, 'guest:login', { name: 'A', color: '#ff0000' })).toMatchObject({ ok: false, code: 'NAME_INVALID' });
    expect(await emit<Ack>(s, 'guest:login', { name: 'Ana', color: 'rojo' })).toMatchObject({ ok: false, code: 'INVALID_PAYLOAD' });
    expect(await emit<Ack>(s, 'room:create', { config: cfg })).toMatchObject({ ok: false, code: 'NOT_LOGGED_IN' });
  });

  it('crear, aparecer en el lobby, unirse, jugar, chatear, revancha y salir', async () => {
    const ana = await client('Ana', '#e63946');
    const beto = await client('Beto', '#457b9d');

    // Lobby en vivo
    const sub = await emit<Ack<{ rooms: unknown[] }>>(beto.s, 'lobby:subscribe');
    expect(sub.ok).toBe(true);
    const lobbyUpdate = once<{ rooms: Array<{ code: string }> }>(beto.s, 'lobby:update');
    const created = await emit<Ack<{ room: RoomState }>>(ana.s, 'room:create', { config: cfg });
    if (!created.ok) throw new Error(created.code);
    const code = created.room.code;
    expect((await lobbyUpdate).rooms.map((r) => r.code)).toContain(code);

    // Color repetido -> COLOR_TAKEN; con otro color entra
    const clash = await client('Cris', '#E63946');
    expect(await emit<Ack>(clash.s, 'room:join', { code })).toMatchObject({ ok: false, code: 'COLOR_TAKEN' });

    const joinedPlaying = once<{ roundNumber: number }>(ana.s, 'game:roundStart');
    const joined = await emit<Ack<{ room: RoomState }>>(beto.s, 'room:join', { code });
    expect(joined.ok).toBe(true);

    // Sala llena
    expect(await emit<Ack>(clash.s, 'room:join', { code, color: '#2a9d8f' })).toMatchObject({ ok: false, code: 'ROOM_FULL' });

    await joinedPlaying;

    // Chat en vivo
    const chatMsg = once<{ text: string; name: string; color: string }>(ana.s, 'chat:message');
    expect(await emit<Ack>(beto.s, 'chat:send', { text: '  hola   ' })).toMatchObject({ ok: true });
    expect(await chatMsg).toMatchObject({ text: 'hola', name: 'Beto', color: '#457b9d' });

    // Jugada: el rival solo se entera de que jugó, no de qué jugó
    const seen: unknown[] = [];
    ana.s.on('game:opponentMoved', (p) => seen.push(p));
    ana.s.on('room:state', (p) => seen.push(p));
    const result = once<{ winnerId: string; moves: Record<string, string> }>(ana.s, 'game:roundResult');
    expect(await emit<Ack>(beto.s, 'game:move', { move: 'rock' })).toMatchObject({ ok: true });
    expect(await emit<Ack>(beto.s, 'game:move', { move: 'paper' })).toMatchObject({ ok: false, code: 'ALREADY_MOVED' });
    expect(JSON.stringify(seen)).not.toContain('rock');
    await emit<Ack>(ana.s, 'game:move', { move: 'scissors' });
    const r = await result;
    expect(r.winnerId).toBe(beto.id);
    expect(r.moves[beto.id]).toBe('rock');

    // Fin de partida (1 ronda) y revancha: requiere a ambos
    const over = await once<{ winnerId: string }>(ana.s, 'game:over');
    expect(over.winnerId).toBe(beto.id);
    expect(await emit<Ack>(ana.s, 'game:rematch')).toMatchObject({ ok: true });
    const again = once<RoomState>(ana.s, 'room:state');
    const restarted = once<{ roundNumber: number }>(ana.s, 'game:roundStart');
    expect(await emit<Ack>(beto.s, 'game:rematch')).toMatchObject({ ok: true });
    expect((await again).phase).toBe('countdown');
    await restarted;

    // Salir en medio de la partida: el rival gana por abandono
    const forfeit = once<{ winnerId: string; reason: string }>(beto.s, 'game:over');
    expect(await emit<Ack>(ana.s, 'room:leave')).toMatchObject({ ok: true });
    expect(await forfeit).toMatchObject({ winnerId: beto.id, reason: 'forfeit' });
    expect(await emit<Ack>(ana.s, 'game:move', { move: 'rock' })).toMatchObject({ ok: false, code: 'NOT_IN_ROOM' });
  });

  it('rate limit del chat: 5 mensajes / 10 s', async () => {
    const a = await client('Lia', '#111111');
    await emit(a.s, 'room:create', { config: cfg });
    const results: Ack[] = [];
    for (let i = 0; i < 7; i++) results.push(await emit<Ack>(a.s, 'chat:send', { text: `m${i}` }));
    expect(results.filter((r) => r.ok)).toHaveLength(5);
    expect(results[5]).toMatchObject({ ok: false, code: 'RATE_LIMITED' });
    await emit(a.s, 'room:leave');
  });

  it('valida la configuración de sala (turno máx. 30 s)', async () => {
    const a = await client('Max', '#222222');
    expect(await emit<Ack>(a.s, 'room:create', { config: { ...cfg, turnSeconds: 31 } })).toMatchObject({ ok: false, code: 'INVALID_PAYLOAD' });
    expect(await emit<Ack>(a.s, 'room:create', { config: { ...cfg, rounds: 4 } })).toMatchObject({ ok: false, code: 'INVALID_PAYLOAD' });
    expect(await emit<Ack>(a.s, 'room:create', { config: { ...cfg, name: 'ab' } })).toMatchObject({ ok: false, code: 'INVALID_PAYLOAD' });
  });
});

describe('reconexión', () => {
  it('con el token recupera la sala y el historial dentro de la ventana de gracia', async () => {
    const a = await client('Rita', '#333333');
    const created = await emit<Ack<{ room: RoomState }>>(a.s, 'room:create', { config: cfg });
    if (!created.ok) throw new Error(created.code);
    await emit(a.s, 'chat:send', { text: 'sigo aquí' });
    a.s.disconnect();

    const s2: C = connect(url, { transports: ['websocket'], forceNew: true });
    sockets.push(s2);
    await once(s2, 'connect');
    const r = await emit<Ack<LoginOk>>(s2, 'guest:login', { token: a.token });
    if (!r.ok) throw new Error(r.code);
    expect(r.room?.code).toBe(created.room.code);
    expect(r.chat?.map((m) => m.text)).toContain('sigo aquí');

    expect(await emit<Ack>(s2, 'guest:login', { token: 'token-que-no-existe-xxxx' })).toMatchObject({ ok: false, code: 'SESSION_EXPIRED' });
  });

  it('un socket nuevo con el mismo token reemplaza al anterior', async () => {
    const a = await client('Teo', '#444444');
    const dropped = once(a.s, 'disconnect');
    const s2: C = connect(url, { transports: ['websocket'], forceNew: true });
    sockets.push(s2);
    await once(s2, 'connect');
    const r = await emit<Ack<LoginOk>>(s2, 'guest:login', { token: a.token });
    expect(r.ok).toBe(true);
    await dropped;
  });
});

describe('inactividad', () => {
  it('cierra la sala sin actividad, avisa antes y devuelve a los jugadores al lobby', async () => {
    const a = await client('Uma', '#555555');
    const created = await emit<Ack<{ room: RoomState }>>(a.s, 'room:create', { config: cfg });
    if (!created.ok) throw new Error(created.code);
    const closing = once<{ closesAt: number }>(a.s, 'room:closing', 5000);
    const closed = once<{ reason: string }>(a.s, 'room:closed', 5000);
    expect((await closing).closesAt).toBeGreaterThan(Date.now());
    expect(await closed).toEqual({ reason: 'inactivity' });
    expect(app.ctx.rooms.get(created.room.code)).toBeUndefined();
    // Ya puede crear otra sala
    expect((await emit<Ack>(a.s, 'room:create', { config: cfg })).ok).toBe(true);
  }, 10_000);
});
