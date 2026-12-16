/** Milisegundos que faltan para `deadline` (hora del servidor) dado el desfase de reloj. */
export function remainingMs(deadline: number, now: number, offset: number): number {
  return Math.max(0, deadline - (now + offset));
}
