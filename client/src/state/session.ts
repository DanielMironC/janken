import { api } from './api';
import { clearToken, loadToken, saveProfile, saveToken, socket } from './socket';
import { applyRoomState, clearRoom, pushToast, useStore } from './store';
import type { Ack, LoginOk } from '../../../shared/types';
import { es } from '../lib/i18n/es';
import { errorText } from '../lib/errors';

/** Aplica un login exitoso al store (también restaura sala e historial). */
export function applyLogin(r: LoginOk) {
  saveToken(r.token);
  useStore.setState({ me: r.player, clockOffset: r.serverTime - Date.now(), ready: true });
  if (r.room) {
    applyRoomState(r.room);
    useStore.setState({ chat: r.chat ?? [] });
  } else {
    clearRoom();
  }
}

export async function loginAsGuest(name: string, color: string): Promise<Ack<LoginOk>> {
  const r = await api.login({ name, color });
  if (r.ok) {
    saveProfile({ name, color });
    applyLogin(r);
  }
  return r;
}

/** Intenta restaurar la sesión con el token guardado. */
export async function restoreSession() {
  const token = loadToken();
  if (!token) {
    useStore.setState({ ready: true });
    return;
  }
  const r = await api.login({ token });
  if (r.ok) {
    applyLogin(r);
  } else {
    if (r.code === 'SESSION_EXPIRED') clearToken();
    useStore.setState({ me: null, ready: true });
    if (r.code !== 'SESSION_EXPIRED') pushToast(errorText(r), 'error');
  }
}

let wired = false;

/** Registra los eventos del socket una sola vez y conecta. */
export function startSocket() {
  if (wired) return;
  wired = true;
  const set = useStore.setState;

  socket.on('connect', () => {
    set({ connection: 'connected' });
    void restoreSession();
  });
  socket.on('disconnect', (reason) => {
    if (reason === 'io server disconnect') {
      // El servidor cerró esta conexión (p. ej. otra pestaña tomó la sesión)
      set({ connection: 'disconnected' });
      pushToast(es.sessionElsewhere, 'error', 8000);
    } else if (reason === 'io client disconnect') {
      set({ connection: 'disconnected' });
    } else {
      set({ connection: 'reconnecting' });
    }
  });
  socket.on('connect_error', () => set({ connection: 'reconnecting' }));
  socket.io.on('reconnect_attempt', () => set({ connection: 'reconnecting' }));

  socket.on('lobby:update', ({ rooms }) => set({ lobby: rooms }));
  socket.on('room:state', applyRoomState);
  socket.on('game:roundStart', () => set({ myMove: null, moved: [], lastRound: null }));
  socket.on('game:opponentMoved', ({ playerId }) =>
    set((s) => (s.moved.includes(playerId) ? s : { moved: [...s.moved, playerId] })),
  );
  socket.on('game:roundResult', (r) => set({ lastRound: r }));
  socket.on('game:over', (o) => set({ lastOver: o }));
  socket.on('chat:message', (m) => set((s) => ({ chat: [...s.chat, m].slice(-200) })));
  socket.on('room:closing', (c) => set({ closing: c }));
  socket.on('room:closed', ({ reason }) => {
    clearRoom();
    pushToast(reason === 'inactivity' ? es.room.closedInactivity : es.room.closedEmpty, 'info', 7000);
  });
  socket.on('error', ({ code, message }) => pushToast(errorText({ ok: false, code, message }), 'error'));

  socket.connect();
}

export function logout() {
  clearToken();
  socket.disconnect();
  useStore.setState({ me: null });
  socket.connect();
}
