import type { Move, RoundReason } from '../../../shared/types.js';

export interface RoundOutcome {
  winner: 'a' | 'b' | null;
  reason: RoundReason;
}

const BEATS: Record<Move, Move> = { rock: 'scissors', scissors: 'paper', paper: 'rock' };

/** Resuelve una ronda. `null` = el jugador no jugó a tiempo. */
export function resolveRound(a: Move | null, b: Move | null): RoundOutcome {
  if (a === null && b === null) return { winner: null, reason: 'voided' };
  if (a === null) return { winner: 'b', reason: 'timeout' };
  if (b === null) return { winner: 'a', reason: 'timeout' };
  if (a === b) return { winner: null, reason: 'tie' };
  return BEATS[a] === b ? { winner: 'a', reason: 'normal' } : { winner: 'b', reason: 'normal' };
}

/** Mejor de N: victorias necesarias para ganar la partida. */
export function winsNeeded(rounds: number): number {
  return Math.ceil(rounds / 2);
}
