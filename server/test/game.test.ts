import { describe, expect, it } from 'vitest';
import { resolveRound, winsNeeded } from '../src/domain/game.js';

describe('resolveRound', () => {
  it('piedra > tijeras > papel > piedra', () => {
    expect(resolveRound('rock', 'scissors')).toEqual({ winner: 'a', reason: 'normal' });
    expect(resolveRound('scissors', 'paper')).toEqual({ winner: 'a', reason: 'normal' });
    expect(resolveRound('paper', 'rock')).toEqual({ winner: 'a', reason: 'normal' });
    expect(resolveRound('scissors', 'rock')).toEqual({ winner: 'b', reason: 'normal' });
  });
  it('empate', () => {
    expect(resolveRound('paper', 'paper')).toEqual({ winner: null, reason: 'tie' });
  });
  it('timeout: pierde quien no jugó', () => {
    expect(resolveRound(null, 'rock')).toEqual({ winner: 'b', reason: 'timeout' });
    expect(resolveRound('rock', null)).toEqual({ winner: 'a', reason: 'timeout' });
  });
  it('nadie jugó: ronda anulada', () => {
    expect(resolveRound(null, null)).toEqual({ winner: null, reason: 'voided' });
  });
});

describe('winsNeeded', () => {
  it('mejor de N', () => {
    expect([1, 3, 5, 7].map(winsNeeded)).toEqual([1, 2, 3, 4]);
  });
});
