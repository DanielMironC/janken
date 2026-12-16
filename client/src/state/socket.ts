import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '../../../shared/types';

export type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

const url = import.meta.env.VITE_SERVER_URL || (import.meta.env.DEV ? 'http://localhost:3001' : undefined);

export const socket: AppSocket = io(url, {
  autoConnect: false,
  reconnection: true,
  reconnectionDelay: 500,
  reconnectionDelayMax: 4000,
});

export const TOKEN_KEY = 'ttt.token';
export const PROFILE_KEY = 'ttt.profile';

export const saveToken = (t: string) => localStorage.setItem(TOKEN_KEY, t);
export const loadToken = () => localStorage.getItem(TOKEN_KEY);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

export interface Profile {
  name: string;
  color: string;
}
export function loadProfile(): Profile | null {
  try {
    const p = JSON.parse(localStorage.getItem(PROFILE_KEY) ?? 'null');
    return p && typeof p.name === 'string' && typeof p.color === 'string' ? p : null;
  } catch {
    return null;
  }
}
export const saveProfile = (p: Profile) => localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
