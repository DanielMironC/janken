import type { Ack, ErrorCode } from '../../../shared/types.js';

export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  INVALID_PAYLOAD: 'Datos inválidos.',
  NAME_INVALID: 'El nombre debe tener entre 2 y 16 caracteres.',
  COLOR_TAKEN: 'Ese color ya lo usa el otro jugador. Elige otro.',
  ROOM_NOT_FOUND: 'La sala no existe o ya se cerró.',
  ROOM_FULL: 'La sala está llena.',
  NOT_IN_ROOM: 'No estás en una sala.',
  ALREADY_IN_ROOM: 'Ya estás en una sala.',
  RATE_LIMITED: 'Vas muy rápido, espera un momento.',
  INVALID_PHASE: 'Esa acción no está disponible ahora.',
  ALREADY_MOVED: 'Ya jugaste en esta ronda.',
  SESSION_EXPIRED: 'Tu sesión expiró. Entra de nuevo.',
  NOT_LOGGED_IN: 'Primero entra como invitado.',
};

type AckFn = ((r: never) => void) | undefined;

export function fail(ack: AckFn, code: ErrorCode, message = ERROR_MESSAGES[code]) {
  if (typeof ack === 'function') (ack as (r: Ack) => void)({ ok: false, code, message });
}

export function ok<T extends object>(ack: AckFn, data?: T) {
  if (typeof ack === 'function') (ack as (r: unknown) => void)({ ok: true, ...(data ?? {}) });
}
