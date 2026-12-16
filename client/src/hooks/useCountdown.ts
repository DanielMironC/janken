import { useEffect, useState } from 'react';
import { remainingMs } from '../lib/time';

/**
 * Milisegundos restantes hasta `deadline` (hora del servidor).
 * Devuelve null si no hay deadline. Se actualiza cada `tickMs`.
 */
export function useCountdown(deadline: number | null, clockOffset: number, tickMs = 100): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (deadline === null) return;
    setNow(Date.now());
    const id = setInterval(() => {
      setNow(Date.now());
    }, tickMs);
    return () => clearInterval(id);
  }, [deadline, tickMs]);
  return deadline === null ? null : remainingMs(deadline, now, clockOffset);
}
