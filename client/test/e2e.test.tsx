// UI real (React + jsdom) contra el servidor real. El rival es un cliente Socket.IO crudo.
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { AddressInfo } from 'node:net';
import { io as connect, type Socket } from 'socket.io-client';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Ack, LoginOk, RoomState } from '../../shared/types';
import { createApp } from '../../server/src/app';
import { makeTiming } from '../../server/src/config';

let server: ReturnType<typeof createApp>;
let rival: Socket;
let App: typeof import('../src/App').App;

const emit = <T,>(ev: string, ...a: unknown[]) =>
  new Promise<T>((res) => (rival as any).emit(ev, ...a, res));

beforeAll(async () => {
  server = createApp({ port: 0, clientOrigins: ['*'], timing: makeTiming(0.05) });
  await new Promise<void>((r) => server.httpServer.listen(0, r));
  const port = (server.httpServer.address() as AddressInfo).port;
  vi.stubEnv('VITE_SERVER_URL', `http://localhost:${port}`);
  App = (await import('../src/App')).App;

  rival = connect(`http://localhost:${port}`, { transports: ['websocket'], forceNew: true });
  await new Promise<void>((r) => rival.once('connect', () => r()));
});

afterAll(async () => {
  rival.disconnect();
  cleanup();
  await server.close();
  server.httpServer.close();
});

describe('flujo de usuario completo', () => {
  it('entra como invitado, se une a una sala, juega, chatea, revancha y sale', async () => {
    // El rival (Beto) crea la sala con 1 ronda
    const login = await emit<Ack<LoginOk>>('guest:login', { name: 'Beto', color: '#2a9d8f' });
    if (!login.ok) throw new Error(login.code);
    const created = await emit<Ack<{ room: RoomState }>>('room:create', { config: { name: 'Sala E2E', rounds: 1, turnSeconds: 10 } });
    if (!created.ok) throw new Error(created.code);
    const code = created.room.code;

    // --- UI: pantalla de entrada ---
    render(<App />);
    const nameInput = await screen.findByLabelText(/Tu nombre/);
    fireEvent.change(nameInput, { target: { value: 'Ana' } });
    fireEvent.click(screen.getByRole('radio', { name: '#e63946' }));
    expect(within(screen.getByText('Así se verá tu carta').parentElement!).getByTestId('player-card')).toHaveTextContent('Ana');
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    // --- Lobby: aparece la sala del rival en vivo ---
    expect(await screen.findByText('Sala E2E')).toBeInTheDocument();
    expect(screen.getByText('1/2')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Unirse' }));

    // --- Sala: la partida arranca sola con el segundo jugador ---
    expect(await screen.findByRole('heading', { name: 'Sala E2E' })).toBeInTheDocument();
    const rock = await screen.findByRole('button', { name: /Piedra/ }, { timeout: 4000 });
    await waitFor(() => expect(rock).toBeEnabled());
    expect(screen.getByText('Elige tu jugada')).toBeInTheDocument();

    // Ana juega Piedra; Beto juega Tijeras -> gana Ana
    fireEvent.click(rock);
    expect(await screen.findByText('Jugada enviada. Esperando al rival…')).toBeInTheDocument();
    expect(await emit('game:move', { move: 'scissors' })).toMatchObject({ ok: true });
    expect(await screen.findByText('¡Ganaste la ronda!')).toBeInTheDocument();

    // --- Fin de partida: botones independientes del chat ---
    const again = await screen.findByRole('button', { name: 'Volver a jugar' }, { timeout: 4000 });
    expect(screen.getByText('¡Ganaste la partida!')).toBeInTheDocument();

    // Chat en vivo desde el rival, sin tocar el juego
    const chatSeen = new Promise<void>((r) => rival.once('chat:message', () => r()));
    const box = screen.getByLabelText('Escribe un mensaje…');
    fireEvent.change(box, { target: { value: 'buena partida' } });
    fireEvent.submit(box.closest('form')!);
    await chatSeen;
    expect(await screen.findByText('buena partida')).toBeInTheDocument();
    expect(await emit('chat:send', { text: 'gracias' })).toMatchObject({ ok: true });
    expect(await screen.findByText('gracias')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Volver a jugar' })).toBeEnabled();

    // Revancha: Ana vota, queda esperando; al votar Beto, arranca otra partida
    fireEvent.click(again);
    expect(await screen.findByRole('button', { name: 'Esperando al rival…' })).toBeDisabled();
    expect(await emit('game:rematch')).toMatchObject({ ok: true });
    await screen.findByRole('button', { name: /Piedra/ }, { timeout: 4000 });

    // Ana sale en medio de la partida (confirmación) -> vuelve al lobby y Beto gana por abandono
    const forfeit = new Promise<{ reason: string }>((r) => rival.once('game:over', r));
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    fireEvent.click(screen.getByRole('button', { name: 'Salir de la sala' }));
    expect(await screen.findByRole('heading', { name: 'Salas' })).toBeInTheDocument();
    expect(await forfeit).toMatchObject({ reason: 'forfeit' });
  }, 30_000);
});
