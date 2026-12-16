// Fuente de verdad del contrato front/back. Ver specs/shared/protocol.md

export type Move = 'rock' | 'paper' | 'scissors';
export const MOVES: Move[] = ['rock', 'paper', 'scissors'];

export const LIMITS = {
  nameMin: 2,
  nameMax: 16,
  roomNameMin: 3,
  roomNameMax: 24,
  chatMax: 200,
  turnMin: 5,
  turnMax: 30,
  turnDefault: 15,
  roundsOptions: [1, 3, 5, 7] as const,
  inactivityMs: 180_000,
  inactivityWarnMs: 150_000,
  graceMs: 30_000,
  countdownMs: 3_000,
  resultPauseMs: 2_500,
  maxVoidedRounds: 2,
  chatHistory: 100,
} as const;

export interface Player {
  id: string;
  name: string;
  color: string;
  connected: boolean;
}

export type RoundsOption = 1 | 3 | 5 | 7;

export interface RoomConfig {
  name: string;
  rounds: RoundsOption;
  turnSeconds: number;
}

export type RoomPhase = 'waiting' | 'countdown' | 'playing' | 'roundResult' | 'gameOver';

export interface RoomSummary {
  code: string;
  name: string;
  creator: string;
  players: number;
  config: RoomConfig;
}

export interface RoomState {
  code: string;
  config: RoomConfig;
  phase: RoomPhase;
  players: Player[];
  score: Record<string, number>;
  roundNumber: number;
  deadline: number | null;
  rematchVotes: string[];
  closesAt: number;
}

export interface ChatMessage {
  id: string;
  playerId: string;
  name: string;
  color: string;
  text: string;
  ts: number;
}

export type ErrorCode =
  | 'INVALID_PAYLOAD'
  | 'NAME_INVALID'
  | 'COLOR_TAKEN'
  | 'ROOM_NOT_FOUND'
  | 'ROOM_FULL'
  | 'NOT_IN_ROOM'
  | 'ALREADY_IN_ROOM'
  | 'RATE_LIMITED'
  | 'INVALID_PHASE'
  | 'ALREADY_MOVED'
  | 'SESSION_EXPIRED'
  | 'NOT_LOGGED_IN';

export type RoundReason = 'normal' | 'tie' | 'timeout' | 'voided';
export type GameOverReason = 'normal' | 'forfeit' | 'disconnect' | 'voided';

export interface RoundResultPayload {
  roundNumber: number;
  moves: Record<string, Move | null>;
  winnerId: string | null;
  reason: RoundReason;
}

export interface GameOverPayload {
  winnerId: string | null;
  score: Record<string, number>;
  reason: GameOverReason;
}

export type Ack<T = object> = ({ ok: true } & T) | { ok: false; code: ErrorCode; message: string };

export interface LoginPayload {
  /** Obligatorios si no hay token */
  name?: string;
  color?: string;
  /** Token de una sesión previa: restaura la sesión (y la sala, si seguía en una) */
  token?: string;
}

export interface LoginOk {
  token: string;
  player: Player;
  serverTime: number;
  room?: RoomState;
  chat?: ChatMessage[];
}

export interface ClientToServerEvents {
  'guest:login': (p: LoginPayload, ack: (r: Ack<LoginOk>) => void) => void;
  'lobby:subscribe': (ack?: (r: Ack<{ rooms: RoomSummary[] }>) => void) => void;
  'lobby:unsubscribe': () => void;
  'room:create': (p: { config: RoomConfig }, ack: (r: Ack<{ room: RoomState; chat: ChatMessage[] }>) => void) => void;
  'room:join': (p: { code: string; color?: string }, ack: (r: Ack<{ room: RoomState; chat: ChatMessage[] }>) => void) => void;
  'room:leave': (ack?: (r: Ack) => void) => void;
  'game:move': (p: { move: Move }, ack?: (r: Ack) => void) => void;
  'game:rematch': (ack?: (r: Ack) => void) => void;
  'chat:send': (p: { text: string }, ack?: (r: Ack) => void) => void;
}

export interface ServerToClientEvents {
  'lobby:update': (p: { rooms: RoomSummary[] }) => void;
  'room:state': (s: RoomState) => void;
  'game:roundStart': (p: { roundNumber: number; deadline: number }) => void;
  'game:opponentMoved': (p: { playerId: string }) => void;
  'game:roundResult': (p: RoundResultPayload) => void;
  'game:over': (p: GameOverPayload) => void;
  'chat:message': (m: ChatMessage) => void;
  'chat:history': (m: ChatMessage[]) => void;
  'room:closing': (p: { closesAt: number }) => void;
  'room:closed': (p: { reason: 'inactivity' | 'empty' }) => void;
  'player:status': (p: { playerId: string; connected: boolean }) => void;
  error: (p: { code: ErrorCode; message: string }) => void;
}

/** Reglas puras compartidas: luminancia para el color de texto de la carta. */
export function isValidColor(c: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(c);
}
