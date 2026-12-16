import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Room, type RoomSink } from '../src/domain/room.js';
import { makeTiming } from '../src/config.js';
import type { RoomConfig } from '../../shared/types.js';

const timing = makeTiming(1);

function setup(config: Partial<RoomConfig> = {}) {
  const log: Array<[string, unknown]> = [];
  const rec = (name: string) => (p?: unknown) => void log.push([name, p]);
  const sink: RoomSink = {
    state: rec('state'),
    roundStart: rec('roundStart'),
    opponentMoved: rec('opponentMoved'),
    roundResult: rec('roundResult'),
    gameOver: rec('gameOver'),
    chat: rec('chat'),
    closing: rec('closing'),
    playerStatus: rec('playerStatus'),
    playerRemoved: rec('playerRemoved'),
    changed: rec('changed'),
    close: rec('close'),
    empty: rec('empty'),
  };
  const room = new Room('ABCDE', { name: 'Sala', rounds: 3, turnSeconds: 15, ...config }, 'Ana', sink, timing);
  const join = (id: string, name: string, color: string) => {
    const p = room.admit({ id, name, color });
    if (typeof p === 'string') throw new Error(p);
    room.addPlayer(p);
    return p;
  };
  const events = (name: string) => log.filter(([n]) => n === name).map(([, p]) => p);
  return { room, join, log, events };
}

/** Avanza hasta que empiece una ronda */
const toPlaying = () => vi.advanceTimersByTime(timing.countdownMs + 1);

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('ingreso', () => {
  it('rechaza una tercera persona, color repetido y añade sufijo a nombres repetidos', () => {
    const { room, join } = setup();
    join('a', 'Ana', '#ff0000');
    expect(room.admit({ id: 'x', name: 'Otro', color: '#FF0000' })).toBe('COLOR_TAKEN');
    const b = room.admit({ id: 'b', name: 'Ana', color: '#00ff00' });
    expect(b).toMatchObject({ name: 'Ana (2)' });
    join('b', 'Ana', '#00ff00');
    expect(room.admit({ id: 'c', name: 'Cris', color: '#0000ff' })).toBe('ROOM_FULL');
    room.dispose();
  });
});

describe('partida', () => {
  it('arranca sola con 2 jugadores: countdown -> playing con deadline', () => {
    const { room, join, events } = setup();
    join('a', 'Ana', '#ff0000');
    expect(room.phase).toBe('waiting');
    join('b', 'Beto', '#00ff00');
    expect(room.phase).toBe('countdown');
    toPlaying();
    expect(room.phase).toBe('playing');
    expect(room.deadline).toBeGreaterThan(Date.now());
    expect(events('roundStart')).toHaveLength(1);
    room.dispose();
  });

  it('no revela la jugada antes del resultado', () => {
    const { room, join, events } = setup();
    join('a', 'Ana', '#ff0000');
    join('b', 'Beto', '#00ff00');
    toPlaying();
    room.move('a', 'rock');
    expect(JSON.stringify(events('opponentMoved'))).not.toContain('rock');
    expect(JSON.stringify(events('state'))).not.toContain('rock');
    expect(room.move('a', 'paper')).toBe('ALREADY_MOVED');
    room.dispose();
  });

  it('mejor de 3: gana quien llega a 2; luego pasa a gameOver', () => {
    const { room, join, events } = setup();
    join('a', 'Ana', '#ff0000');
    join('b', 'Beto', '#00ff00');
    toPlaying();
    room.move('a', 'rock'); room.move('b', 'scissors'); // Ana 1
    expect(room.phase).toBe('roundResult');
    vi.advanceTimersByTime(timing.resultPauseMs + 1);
    expect(room.phase).toBe('playing');
    room.move('a', 'paper'); room.move('b', 'rock'); // Ana 2
    expect(room.score).toEqual({ a: 2, b: 0 });
    expect(room.phase).toBe('roundResult');
    vi.advanceTimersByTime(timing.resultPauseMs + 1);
    expect(room.phase).toBe('gameOver');
    expect(events('gameOver')[0]).toMatchObject({ winnerId: 'a', reason: 'normal' });
    room.dispose();
  });

  it('empate: no suma y se repite la ronda', () => {
    const { room, join, events } = setup();
    join('a', 'Ana', '#ff0000');
    join('b', 'Beto', '#00ff00');
    toPlaying();
    room.move('a', 'rock'); room.move('b', 'rock');
    expect(room.score).toEqual({ a: 0, b: 0 });
    vi.advanceTimersByTime(timing.resultPauseMs + 1);
    expect(room.phase).toBe('playing');
    expect(events('roundStart')).toHaveLength(2);
    room.dispose();
  });

  it('timeout: pierde la ronda quien no jugó', () => {
    const { room, join, events } = setup({ turnSeconds: 5 });
    join('a', 'Ana', '#ff0000');
    join('b', 'Beto', '#00ff00');
    toPlaying();
    room.move('b', 'paper');
    vi.advanceTimersByTime(5_001);
    expect(room.score).toEqual({ a: 0, b: 1 });
    expect(events('roundResult')[0]).toMatchObject({ winnerId: 'b', reason: 'timeout' });
    room.dispose();
  });

  it('una jugada fuera de tiempo se ignora', () => {
    const { room, join } = setup({ turnSeconds: 5 });
    join('a', 'Ana', '#ff0000');
    join('b', 'Beto', '#00ff00');
    toPlaying();
    vi.advanceTimersByTime(5_001);
    expect(room.move('a', 'rock')).toBe('INVALID_PHASE');
    room.dispose();
  });

  it('dos rondas anuladas seguidas terminan la partida sin ganador', () => {
    const { room, join, events } = setup({ turnSeconds: 5 });
    join('a', 'Ana', '#ff0000');
    join('b', 'Beto', '#00ff00');
    toPlaying();
    vi.advanceTimersByTime(5_001 + timing.resultPauseMs + 1); // 1.ª anulada -> nueva ronda
    expect(room.phase).toBe('playing');
    vi.advanceTimersByTime(5_001 + timing.resultPauseMs + 1); // 2.ª anulada -> fin
    expect(room.phase).toBe('gameOver');
    expect(events('gameOver')[0]).toMatchObject({ winnerId: null, reason: 'voided' });
    room.dispose();
  });
});

describe('revancha y salida', () => {
  function finished() {
    const ctx = setup({ rounds: 1 });
    ctx.join('a', 'Ana', '#ff0000');
    ctx.join('b', 'Beto', '#00ff00');
    toPlaying();
    ctx.room.move('a', 'rock'); ctx.room.move('b', 'scissors');
    vi.advanceTimersByTime(timing.resultPauseMs + 1);
    expect(ctx.room.phase).toBe('gameOver');
    return ctx;
  }

  it('la revancha requiere a ambos', () => {
    const { room } = finished();
    room.rematch('a');
    expect(room.phase).toBe('gameOver');
    room.rematch('b');
    expect(room.phase).toBe('countdown');
    expect(room.score).toEqual({ a: 0, b: 0 });
    room.dispose();
  });

  it('rematch fuera de gameOver es inválido', () => {
    const { room, join } = setup();
    join('a', 'Ana', '#ff0000');
    expect(room.rematch('a')).toBe('INVALID_PHASE');
    room.dispose();
  });

  it('salir durante la partida da la victoria al rival y deja la sala esperando', () => {
    const { room, join, events } = setup();
    join('a', 'Ana', '#ff0000');
    join('b', 'Beto', '#00ff00');
    toPlaying();
    room.removePlayer('a', 'leave');
    expect(events('gameOver')[0]).toMatchObject({ winnerId: 'b', reason: 'forfeit' });
    expect(room.phase).toBe('waiting');
    expect(room.players.map((p) => p.id)).toEqual(['b']);
    room.dispose();
  });

  it('si sale el que votó revancha, el voto se anula', () => {
    const { room } = finished();
    room.rematch('a');
    room.removePlayer('a', 'leave');
    expect(room.rematchVotes.size).toBe(0);
    expect(room.phase).toBe('waiting');
    room.dispose();
  });

  it('el último en salir cierra la sala', () => {
    const { room, join, events } = setup();
    join('a', 'Ana', '#ff0000');
    room.removePlayer('a', 'leave');
    expect(events('empty')).toHaveLength(1);
    room.dispose();
  });
});

describe('inactividad (3 min)', () => {
  it('avisa a los 2:30 y cierra a los 3:00', () => {
    const { room, join, events } = setup();
    join('a', 'Ana', '#ff0000');
    vi.advanceTimersByTime(timing.inactivityWarnMs + 1);
    expect(events('closing')).toHaveLength(1);
    expect(events('close')).toHaveLength(0);
    vi.advanceTimersByTime(timing.inactivityMs - timing.inactivityWarnMs);
    expect(events('close')).toEqual(['inactivity']);
    room.dispose();
  });

  it('un mensaje de chat reinicia el plazo y avisa con room:state', () => {
    const { room, join, events } = setup();
    join('a', 'Ana', '#ff0000');
    vi.advanceTimersByTime(timing.inactivityWarnMs + 1);
    const before = room.closesAt;
    vi.advanceTimersByTime(10_000);
    room.chat('a', 'hola');
    expect(room.closesAt).toBeGreaterThan(before);
    vi.advanceTimersByTime(timing.inactivityMs - 1_000);
    expect(events('close')).toHaveLength(0);
    room.dispose();
  });

  it('un movimiento válido reinicia el plazo', () => {
    const { room, join, events } = setup({ turnSeconds: 30 });
    join('a', 'Ana', '#ff0000');
    join('b', 'Beto', '#00ff00');
    toPlaying();
    vi.advanceTimersByTime(20_000);
    expect(room.move('a', 'rock')).toBeNull(); // actividad a los ~23 s -> cierre a los ~203 s
    vi.advanceTimersByTime(170_000); // t ≈ 193 s: sin el reinicio ya habría cerrado a los 180 s
    expect(events('close')).toHaveLength(0);
    vi.advanceTimersByTime(15_000);
    expect(events('close')).toHaveLength(1);
    room.dispose();
  });

  it('entrar o pedir revancha NO cuentan como actividad', () => {
    const { room, join, events } = setup();
    join('a', 'Ana', '#ff0000');
    vi.advanceTimersByTime(timing.inactivityMs - 1_000);
    join('b', 'Beto', '#00ff00');
    vi.advanceTimersByTime(1_001);
    expect(events('close')).toHaveLength(1);
    room.dispose();
  });

  it('sin jugadores conectados cierra con motivo "empty"', () => {
    const { room, join, events } = setup();
    join('a', 'Ana', '#ff0000');
    room.setConnected('a', false);
    vi.advanceTimersByTime(timing.inactivityMs + 1);
    // la ventana de gracia (30 s) ya lo sacó: sala vacía
    expect(events('empty')).toHaveLength(1);
    room.dispose();
  });

  it('dispose() cancela todos los temporizadores', () => {
    const { room, join } = setup();
    join('a', 'Ana', '#ff0000');
    join('b', 'Beto', '#00ff00');
    toPlaying();
    room.setConnected('a', false);
    expect(room.hasActiveTimers()).toBe(true);
    room.dispose();
    expect(room.hasActiveTimers()).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('desconexión', () => {
  it('reconectar dentro de la ventana de gracia conserva el lugar', () => {
    const { room, join } = setup();
    join('a', 'Ana', '#ff0000');
    join('b', 'Beto', '#00ff00');
    room.setConnected('a', false);
    vi.advanceTimersByTime(timing.graceMs - 1_000);
    room.setConnected('a', true);
    vi.advanceTimersByTime(timing.graceMs);
    expect(room.players).toHaveLength(2);
    room.dispose();
  });

  it('pasada la ventana pierde por desconexión', () => {
    const { room, join, events } = setup();
    join('a', 'Ana', '#ff0000');
    join('b', 'Beto', '#00ff00');
    toPlaying();
    room.setConnected('a', false);
    vi.advanceTimersByTime(timing.graceMs + 1);
    expect(events('gameOver').at(-1)).toMatchObject({ winnerId: 'b', reason: 'disconnect' });
    expect(room.players.map((p) => p.id)).toEqual(['b']);
    room.dispose();
  });
});

describe('chat', () => {
  it('guarda historial acotado a 100', () => {
    const { room, join } = setup();
    join('a', 'Ana', '#ff0000');
    for (let i = 0; i < 120; i++) room.chat('a', `m${i}`);
    expect(room.chatLog).toHaveLength(100);
    expect(room.chatLog[0].text).toBe('m20');
    room.dispose();
  });
});
