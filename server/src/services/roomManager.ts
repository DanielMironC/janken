import type { RoomConfig, RoomSummary } from '../../../shared/types.js';
import type { Timing } from '../config.js';
import { generateCode } from '../lib/code.js';
import { log } from '../lib/log.js';
import { Room, type RoomSink } from '../domain/room.js';

export class RoomManager {
  private rooms = new Map<string, Room>();
  private lobbyTimer: NodeJS.Timeout | null = null;

  constructor(
    private timing: Timing,
    /** Crea el sink que conecta una sala con los sockets */
    private makeSink: (code: string, manager: RoomManager) => RoomSink,
    /** Notifica al lobby (ya agrupado, ~100 ms) */
    private onLobbyChange: () => void,
  ) {}

  get(code: string): Room | undefined {
    return this.rooms.get(code.toUpperCase());
  }

  get size() {
    return this.rooms.size;
  }

  create(config: RoomConfig, creatorName: string): Room {
    const code = generateCode(5, (c) => this.rooms.has(c));
    const room = new Room(code, config, creatorName, this.makeSink(code, this), this.timing);
    this.rooms.set(code, room);
    log('room created', { code, rounds: config.rounds, turnSeconds: config.turnSeconds, open: this.rooms.size });
    return room;
  }

  summaries(): RoomSummary[] {
    return [...this.rooms.values()].map((r) => r.toSummary());
  }

  /** Cierra y elimina una sala: libera sus temporizadores (BE-23). */
  remove(code: string) {
    const room = this.rooms.get(code);
    if (!room) return;
    room.dispose();
    this.rooms.delete(code);
    log('room closed', { code, open: this.rooms.size });
    this.lobbyChanged();
  }

  /** Agrupa notificaciones del lobby (BE-7). */
  lobbyChanged() {
    if (this.lobbyTimer) return;
    this.lobbyTimer = setTimeout(() => {
      this.lobbyTimer = null;
      this.onLobbyChange();
    }, 100);
  }

  shutdown() {
    if (this.lobbyTimer) clearTimeout(this.lobbyTimer);
    for (const r of this.rooms.values()) r.dispose();
    this.rooms.clear();
  }
}
