import { randomBytes, randomUUID } from 'node:crypto';
import type { Player } from '../../../shared/types.js';

export interface Session {
  token: string;
  playerId: string;
  name: string;
  color: string;
  roomCode?: string;
  socketId: string | null;
  lastSeen: number;
}

const SESSION_TTL_MS = 60 * 60 * 1000;

export class SessionStore {
  private byToken = new Map<string, Session>();
  private byPlayer = new Map<string, Session>();
  private sweeper: NodeJS.Timeout;

  constructor(private ttlMs = SESSION_TTL_MS) {
    this.sweeper = setInterval(() => this.sweep(), 60_000);
    this.sweeper.unref();
  }

  create(name: string, color: string): Session {
    const s: Session = {
      token: randomBytes(24).toString('base64url'), // 192 bits
      playerId: randomUUID(),
      name,
      color,
      socketId: null,
      lastSeen: Date.now(),
    };
    this.byToken.set(s.token, s);
    this.byPlayer.set(s.playerId, s);
    return s;
  }

  get(token: string): Session | undefined {
    return this.byToken.get(token);
  }

  getByPlayer(playerId: string): Session | undefined {
    return this.byPlayer.get(playerId);
  }

  toPlayer(s: Session): Player {
    return { id: s.playerId, name: s.name, color: s.color, connected: s.socketId !== null };
  }

  /** Elimina sesiones sin socket, sin sala y vencidas. */
  sweep(now = Date.now()) {
    for (const s of this.byToken.values()) {
      if (s.socketId === null && !s.roomCode && now - s.lastSeen > this.ttlMs) {
        this.byToken.delete(s.token);
        this.byPlayer.delete(s.playerId);
      }
    }
  }

  stop() {
    clearInterval(this.sweeper);
  }
}
