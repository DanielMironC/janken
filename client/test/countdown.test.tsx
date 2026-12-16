import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCountdown } from '../src/hooks/useCountdown';
import { remainingMs } from '../src/lib/time';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('remainingMs', () => {
  it('corrige el desfase entre el reloj local y el del servidor', () => {
    // el servidor va 5 s adelantado: su "ahora" es local + 5000
    expect(remainingMs(20_000, 10_000, 5_000)).toBe(5_000);
    expect(remainingMs(1_000, 10_000, 0)).toBe(0); // nunca negativo
  });
});

describe('useCountdown', () => {
  it('cuenta hacia atrás y se detiene en 0', () => {
    vi.setSystemTime(0);
    const { result } = renderHook(() => useCountdown(3_000, 0));
    expect(result.current).toBe(3_000);
    act(() => { vi.advanceTimersByTime(1_000); });
    expect(result.current).toBe(2_000);
    act(() => { vi.advanceTimersByTime(5_000); });
    expect(result.current).toBe(0);
  });
  it('devuelve null sin deadline', () => {
    const { result } = renderHook(() => useCountdown(null, 0));
    expect(result.current).toBeNull();
  });
});
