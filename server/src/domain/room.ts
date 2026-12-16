import { randomUUID } from 'node:crypto';
import {
  LIMITS,
  type ChatMessage,
  type ErrorCode,
  type GameOverPayload,
  type Move,
  type Player,
  type RoomConfig,
  type RoomPhase,
  type RoomState,
  type RoomSummary,
  type RoundResultPayload,
} from '../../../shared/types.js';
import type { Timing } from '../config.js';
import { resolveRound, winsNeeded } from './game.js';

/** Salida del dominio: el Room no conoce sockets, solo emite a través de esto. */
export interface RoomSink {
  state(s: RoomState): void;
  roundStart(p: { roundNumber: number; deadline: number }): void;
  opponentMoved(p: { playerId: string }): void;
  roundResult(p: RoundResultPayload): void;
  gameOver(p: GameOverPayload): void;
  chat(m: ChatMessage): void;
  closing(p: { closesAt: number }): void;
  playerStatus(p: { playerId: string; connected: boolean }): void;
  /** El jugador ya no pertenece a la sala (salió o venció la ventana de gracia) */
  playerRemoved(playerId: string): void;
  /** Cambió algo visible en el lobby (ocupación) */
  changed(): void;
  /** La sala debe cerrarse (inactividad o sala vacía de jugadores conectados) */
  close(reason: 'inactivity' | 'empty'): void;
  /** El último jugador salió: cerrar sin avisar */
  empty(): void;
}

export interface JoinIdentity {
  id: string;
  name: string;
  color: string;
}

const IN_GAME: RoomPhase[] = ['countdown', 'playing', 'roundResult'];

export class Room {
  readonly code: string;
  readonly config: RoomConfig;
  readonly creator: string;
  players: Player[] = [];
  phase: RoomPhase = 'waiting';
  score: Record<string, number> = {};
  roundNumber = 0;
  deadline: number | null = null;
  rematchVotes = new Set<string>();
  chatLog: ChatMessage[] = [];
  closesAt = 0;

  private moves = new Map<string, Move>();
  private voidedStreak = 0;
  private pendingOver: GameOverPayload | null = null;
  private roundTimer: NodeJS.Timeout | null = null;
  private phaseTimer: NodeJS.Timeout | null = null;
  private inactivityTimer: NodeJS.Timeout | null = null;
  private warnTimer: NodeJS.Timeout | null = null;
  private graceTimers = new Map<string, NodeJS.Timeout>();
  private warned = false;
  private disposed = false;

  constructor(
    code: string,
    config: RoomConfig,
    creator: string,
    private sink: RoomSink,
    private timing: Timing,
  ) {
    this.code = code;
    this.config = config;
    this.creator = creator;
    this.scheduleInactivity();
  }

  // ---------- Vistas ----------

  toState(): RoomState {
    return {
      code: this.code,
      config: this.config,
      phase: this.phase,
      players: this.players.map((p) => ({ ...p })),
      score: { ...this.score },
      roundNumber: this.roundNumber,
      deadline: this.deadline,
      rematchVotes: [...this.rematchVotes],
      closesAt: this.closesAt,
    };
  }

  toSummary(): RoomSummary {
    return {
      code: this.code,
      name: this.config.name,
      creator: this.creator,
      players: this.players.length,
      config: this.config,
    };
  }

  private emitState() {
    if (!this.disposed) this.sink.state(this.toState());
  }

  // ---------- Ingreso y salida ----------

  /** Comprueba cupo y color; devuelve el Player de la sala (con sufijo de nombre si hace falta). */
  admit(identity: JoinIdentity): Player | ErrorCode {
    if (this.players.some((p) => p.id === identity.id)) return 'ALREADY_IN_ROOM';
    if (this.players.length >= 2) return 'ROOM_FULL';
    const color = identity.color.toLowerCase();
    if (this.players.some((p) => p.color.toLowerCase() === color)) return 'COLOR_TAKEN';
    let name = identity.name;
    let n = 2;
    while (this.players.some((p) => p.name === name)) name = `${identity.name} (${n++})`;
    return { id: identity.id, name, color, connected: true };
  }

  addPlayer(player: Player) {
    this.players.push(player);
    this.score[player.id] = 0;
    this.sink.changed();
    if (this.players.length === 2 && this.phase === 'waiting') this.startCountdown();
    else this.emitState();
  }

  removePlayer(id: string, how: 'leave' | 'disconnect') {
    const idx = this.players.findIndex((p) => p.id === id);
    if (idx === -1) return;
    this.clearGrace(id);
    const other = this.players.find((p) => p.id !== id);
    const inGame = IN_GAME.includes(this.phase) && !!other;
    const finalScore = { ...this.score };

    this.players.splice(idx, 1);
    delete this.score[id];
    this.rematchVotes.delete(id);
    this.sink.playerRemoved(id);

    this.clearRoundTimer();
    this.clearPhaseTimer();
    this.pendingOver = null;
    this.moves.clear();
    this.deadline = null;

    if (inGame && other) {
      this.sink.gameOver({
        winnerId: other.id,
        score: finalScore,
        reason: how === 'leave' ? 'forfeit' : 'disconnect',
      });
    }

    this.sink.changed();
    if (this.players.length === 0) {
      this.sink.empty();
      return;
    }
    // Queda un jugador esperando rival: se reinicia la sala.
    this.phase = 'waiting';
    this.roundNumber = 0;
    this.voidedStreak = 0;
    this.rematchVotes.clear();
    for (const p of this.players) this.score[p.id] = 0;
    this.emitState();
  }

  setConnected(id: string, connected: boolean) {
    const p = this.players.find((x) => x.id === id);
    if (!p || p.connected === connected) return;
    p.connected = connected;
    this.sink.playerStatus({ playerId: id, connected });
    if (connected) {
      this.clearGrace(id);
    } else {
      this.graceTimers.set(
        id,
        setTimeout(() => {
          this.graceTimers.delete(id);
          this.removePlayer(id, 'disconnect');
        }, this.timing.graceMs),
      );
    }
    this.emitState();
  }

  // ---------- Partida ----------

  private startCountdown() {
    this.clearRoundTimer();
    this.clearPhaseTimer();
    this.phase = 'countdown';
    this.roundNumber = 0;
    this.voidedStreak = 0;
    this.pendingOver = null;
    this.deadline = null;
    this.moves.clear();
    this.rematchVotes.clear();
    for (const p of this.players) this.score[p.id] = 0;
    this.emitState();
    this.phaseTimer = setTimeout(() => this.startRound(), this.timing.countdownMs);
  }

  private turnMs() {
    return this.config.turnSeconds * 1000 * this.timing.turnScale;
  }

  private startRound() {
    if (this.players.length < 2) return;
    this.clearPhaseTimer();
    this.phase = 'playing';
    this.roundNumber += 1;
    this.moves.clear();
    this.deadline = Date.now() + this.turnMs();
    this.emitState();
    this.sink.roundStart({ roundNumber: this.roundNumber, deadline: this.deadline });
    this.roundTimer = setTimeout(() => this.resolve(), this.turnMs());
  }

  move(playerId: string, move: Move): ErrorCode | null {
    if (!this.players.some((p) => p.id === playerId)) return 'NOT_IN_ROOM';
    if (this.phase !== 'playing' || this.deadline === null || Date.now() > this.deadline) return 'INVALID_PHASE';
    if (this.moves.has(playerId)) return 'ALREADY_MOVED';
    this.moves.set(playerId, move);
    this.touchActivity();
    this.sink.opponentMoved({ playerId });
    if (this.moves.size === 2) this.resolve();
    return null;
  }

  private resolve() {
    if (this.phase !== 'playing') return;
    this.clearRoundTimer();
    const [a, b] = this.players;
    const ma = this.moves.get(a.id) ?? null;
    const mb = this.moves.get(b.id) ?? null;
    const outcome = resolveRound(ma, mb);
    const winnerId = outcome.winner === 'a' ? a.id : outcome.winner === 'b' ? b.id : null;
    if (winnerId) this.score[winnerId] += 1;
    this.voidedStreak = outcome.reason === 'voided' ? this.voidedStreak + 1 : 0;

    let over: GameOverPayload | null = null;
    if (winnerId && this.score[winnerId] >= winsNeeded(this.config.rounds)) {
      over = { winnerId, score: { ...this.score }, reason: 'normal' };
    } else if (this.voidedStreak >= LIMITS.maxVoidedRounds) {
      over = { winnerId: null, score: { ...this.score }, reason: 'voided' };
    }
    this.pendingOver = over;
    this.phase = 'roundResult';
    this.deadline = null;
    this.emitState();
    this.sink.roundResult({
      roundNumber: this.roundNumber,
      moves: { [a.id]: ma, [b.id]: mb },
      winnerId,
      reason: outcome.reason,
    });
    this.phaseTimer = setTimeout(() => {
      if (this.pendingOver) this.finishGame(this.pendingOver);
      else this.startRound();
    }, this.timing.resultPauseMs);
  }

  private finishGame(over: GameOverPayload) {
    this.clearPhaseTimer();
    this.pendingOver = null;
    this.phase = 'gameOver';
    this.emitState();
    this.sink.gameOver(over);
  }

  rematch(playerId: string): ErrorCode | null {
    if (!this.players.some((p) => p.id === playerId)) return 'NOT_IN_ROOM';
    if (this.phase !== 'gameOver' || this.players.length < 2) return 'INVALID_PHASE';
    this.rematchVotes.add(playerId);
    if (this.rematchVotes.size === 2) this.startCountdown();
    else this.emitState();
    return null;
  }

  // ---------- Chat ----------

  chat(playerId: string, text: string): ErrorCode | null {
    const p = this.players.find((x) => x.id === playerId);
    if (!p) return 'NOT_IN_ROOM';
    const msg: ChatMessage = {
      id: randomUUID(),
      playerId,
      name: p.name,
      color: p.color,
      text,
      ts: Date.now(),
    };
    this.chatLog.push(msg);
    if (this.chatLog.length > LIMITS.chatHistory) this.chatLog.shift();
    this.touchActivity();
    this.sink.chat(msg);
    return null;
  }

  // ---------- Inactividad ----------

  /** Solo movimientos y chat válidos reinician el plazo de cierre. */
  touchActivity() {
    const wasWarned = this.warned;
    this.scheduleInactivity();
    if (wasWarned) this.emitState();
  }

  private scheduleInactivity() {
    if (this.disposed) return;
    if (this.inactivityTimer) clearTimeout(this.inactivityTimer);
    if (this.warnTimer) clearTimeout(this.warnTimer);
    this.warned = false;
    this.closesAt = Date.now() + this.timing.inactivityMs;
    this.warnTimer = setTimeout(() => {
      this.warned = true;
      this.sink.closing({ closesAt: this.closesAt });
    }, this.timing.inactivityWarnMs);
    this.inactivityTimer = setTimeout(() => {
      const anyConnected = this.players.some((p) => p.connected);
      this.sink.close(anyConnected ? 'inactivity' : 'empty');
    }, this.timing.inactivityMs);
  }

  // ---------- Limpieza ----------

  private clearRoundTimer() {
    if (this.roundTimer) clearTimeout(this.roundTimer);
    this.roundTimer = null;
  }
  private clearPhaseTimer() {
    if (this.phaseTimer) clearTimeout(this.phaseTimer);
    this.phaseTimer = null;
  }
  private clearGrace(id: string) {
    const t = this.graceTimers.get(id);
    if (t) clearTimeout(t);
    this.graceTimers.delete(id);
  }

  /** Cancela todos los temporizadores (BE-23). */
  dispose() {
    this.disposed = true;
    this.clearRoundTimer();
    this.clearPhaseTimer();
    if (this.inactivityTimer) clearTimeout(this.inactivityTimer);
    if (this.warnTimer) clearTimeout(this.warnTimer);
    this.inactivityTimer = this.warnTimer = null;
    for (const t of this.graceTimers.values()) clearTimeout(t);
    this.graceTimers.clear();
  }

  /** Para pruebas: ¿queda algún temporizador activo? */
  hasActiveTimers(): boolean {
    return !!(
      this.roundTimer ||
      this.phaseTimer ||
      this.inactivityTimer ||
      this.warnTimer ||
      this.graceTimers.size
    );
  }
}
