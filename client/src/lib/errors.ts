import type { Ack, ErrorCode } from '../../../shared/types';

const MESSAGES: Record<ErrorCode, string> = {
  INVALID_PAYLOAD: 'Datos inválidos.',
  NAME_INVALID: 'El nombre debe tener entre 2 y 16 caracteres.',
  COLOR_TAKEN: 'Ese color ya lo usa el otro jugador. Elige otro.',
  ROOM_NOT_FOUND: 'La sala no existe o ya se cerró.',
  ROOM_FULL: 'La sala está llena.',
  NOT_IN_ROOM: 'No estás en una sala.',
  ALREADY_IN_ROOM: 'Ya estás en una sala.',
  RATE_LIMITED: 'Vas muy rápido. Espera un momento.',
  INVALID_PHASE: 'Esa acción no está disponible ahora.',
  ALREADY_MOVED: 'Ya jugaste en esta ronda.',
  SESSION_EXPIRED: 'Tu sesión expiró. Entra de nuevo.',
  NOT_LOGGED_IN: 'Primero entra como invitado.',
};

/** Mensaje en español para un ack fallido (usa el del servidor solo si es un detalle de validación). */
export function errorText(r: Extract<Ack, { ok: false }>): string {
  if (r.code === 'INVALID_PAYLOAD' && r.message) return r.message;
  return MESSAGES[r.code] ?? r.message;
}
