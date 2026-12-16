import { create } from 'zustand';
import type {
  ChatMessage,
  GameOverPayload,
  Player,
  RoomState,
  RoomSummary,
  RoundResultPayload,
  Move,
} from '../../../shared/types';

export type ConnectionState = 'connected' | 'reconnecting' | 'disconnected';
export interface Toast {
  id: number;
  text: string;
  kind: 'info' | 'error';
}

export interface AppState {
  connection: ConnectionState;
  /** serverTime - Date.now(), medido al hacer login */
  clockOffset: number;
  /** Ya se intentó restaurar la sesión (o no había token que restaurar) */
  ready: boolean;
  me: Player | null;
  lobby: RoomSummary[] | null;
  room: RoomState | null;
  chat: ChatMessage[];
  lastRound: RoundResultPayload | null;
  lastOver: GameOverPayload | null;
  myMove: Move | null;
  /** ids de jugadores que ya jugaron esta ronda (sin revelar qué jugaron) */
  moved: string[];
  closing: { closesAt: number } | null;
  toasts: Toast[];
}

const initial: AppState = {
  connection: 'reconnecting',
  clockOffset: 0,
  ready: false,
  me: null,
  lobby: null,
  room: null,
  chat: [],
  lastRound: null,
  lastOver: null,
  myMove: null,
  moved: [],
  closing: null,
  toasts: [],
};

export const useStore = create<AppState>(() => ({ ...initial }));

export const resetStore = () => useStore.setState({ ...initial }, true);

// ---------- acciones (funciones puras sobre el store, fáciles de probar) ----------

let toastId = 0;
export function pushToast(text: string, kind: Toast['kind'] = 'info', ttl = 4500) {
  const id = ++toastId;
  useStore.setState((s) => ({ toasts: [...s.toasts, { id, text, kind }] }));
  if (ttl > 0) setTimeout(() => dismissToast(id), ttl);
}

export function dismissToast(id: number) {
  useStore.setState((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
}

/** Limpia todo lo asociado a una sala (al salir o al cerrarse). */
export function clearRoom() {
  useStore.setState({
    room: null,
    chat: [],
    lastRound: null,
    lastOver: null,
    myMove: null,
    moved: [],
    closing: null,
  });
}

/** Aplica un snapshot de sala (idempotente: reemplaza, no mezcla). */
export function applyRoomState(room: RoomState) {
  useStore.setState((s) => {
    const next: Partial<AppState> = { room };
    // Hubo actividad: el cierre programado se pospuso
    if (s.closing && room.closesAt > s.closing.closesAt) next.closing = null;
    // Una partida nueva limpia los restos de la anterior
    if (room.phase === 'countdown') {
      next.lastOver = null;
      next.lastRound = null;
      next.myMove = null;
      next.moved = [];
    }
    return next;
  });
}
