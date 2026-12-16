import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ChatMessage, RoomState } from '../../shared/types';
import { ChatPanel } from '../src/components/ChatPanel';
import { CreateRoomDialog } from '../src/components/CreateRoomDialog';
import { GameOverPanel } from '../src/components/GameOverPanel';
import { MoveButtons } from '../src/components/MoveButtons';
import { PlayerCard } from '../src/components/PlayerCard';

describe('PlayerCard', () => {
  it('usa el color del jugador y texto con contraste', () => {
    render(<PlayerCard name="Ana" color="#e9c46a" />);
    const card = screen.getByTestId('player-card');
    expect(card).toHaveStyle({ background: '#e9c46a', color: '#000000' });
    expect(card).toHaveTextContent('Ana');
  });
});

describe('MoveButtons', () => {
  it('envía la jugada con clic y con teclado', () => {
    const onMove = vi.fn();
    render(<MoveButtons disabled={false} selected={null} onMove={onMove} />);
    fireEvent.click(screen.getByRole('button', { name: /Papel/ }));
    fireEvent.keyDown(window, { key: '3' });
    expect(onMove).toHaveBeenNthCalledWith(1, 'paper');
    expect(onMove).toHaveBeenNthCalledWith(2, 'scissors');
  });
  it('deshabilitado no envía nada', () => {
    const onMove = vi.fn();
    render(<MoveButtons disabled selected="rock" onMove={onMove} />);
    fireEvent.keyDown(window, { key: 'r' });
    expect(onMove).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /Piedra/ })).toBeDisabled();
  });
});

describe('CreateRoomDialog', () => {
  it('crea con valores por defecto (3 rondas, 15 s)', () => {
    const onCreate = vi.fn();
    render(<CreateRoomDialog defaultName="Mi sala" onCreate={onCreate} onCancel={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Crear' }));
    expect(onCreate).toHaveBeenCalledWith({ name: 'Mi sala', rounds: 3, turnSeconds: 15 });
  });
  it('el turno está limitado a 5–30 s y valida el nombre', () => {
    render(<CreateRoomDialog defaultName="ab" onCreate={() => {}} onCancel={() => {}} />);
    const slider = screen.getByRole('slider');
    expect(slider).toHaveAttribute('min', '5');
    expect(slider).toHaveAttribute('max', '30');
    expect(screen.getByRole('button', { name: 'Crear' })).toBeDisabled();
  });
  it('permite elegir rondas', () => {
    const onCreate = vi.fn();
    render(<CreateRoomDialog defaultName="Mi sala" onCreate={onCreate} onCancel={() => {}} />);
    fireEvent.click(screen.getByLabelText('Mejor de 5'));
    fireEvent.click(screen.getByRole('button', { name: 'Crear' }));
    expect(onCreate).toHaveBeenCalledWith(expect.objectContaining({ rounds: 5 }));
  });
});

describe('ChatPanel', () => {
  const msg = (text: string): ChatMessage => ({ id: text, playerId: 'b', name: 'Beto', color: '#2a9d8f', text, ts: 0 });

  it('renderiza el texto como texto, nunca como HTML', () => {
    render(<ChatPanel messages={[msg('<img src=x onerror=alert(1)>')]} meId="a" onSend={async () => ({ ok: true })} />);
    expect(screen.getByText('<img src=x onerror=alert(1)>')).toBeInTheDocument();
    expect(document.querySelector('img')).toBeNull();
  });

  it('limita a 200 caracteres y envía con Enter', async () => {
    const onSend = vi.fn().mockResolvedValue({ ok: true });
    render(<ChatPanel messages={[]} meId="a" onSend={onSend} />);
    const input = screen.getByLabelText('Escribe un mensaje…');
    expect(input).toHaveAttribute('maxlength', '200');
    fireEvent.change(input, { target: { value: 'hola' } });
    fireEvent.submit(input.closest('form')!);
    await waitFor(() => expect(onSend).toHaveBeenCalledWith('hola'));
    await waitFor(() => expect(input).toHaveValue(''));
  });

  it('con rate limit deshabilita el envío y avisa', async () => {
    const onSend = vi.fn().mockResolvedValue({ ok: false, rateLimited: true });
    render(<ChatPanel messages={[]} meId="a" onSend={onSend} />);
    const input = screen.getByLabelText('Escribe un mensaje…');
    fireEvent.change(input, { target: { value: 'spam' } });
    fireEvent.submit(input.closest('form')!);
    expect(await screen.findByRole('alert')).toHaveTextContent('Vas muy rápido');
    expect(input).toBeDisabled();
  });
});

describe('GameOverPanel', () => {
  const room: RoomState = {
    code: 'ABCDE', config: { name: 'S', rounds: 3, turnSeconds: 15 }, phase: 'gameOver',
    players: [
      { id: 'a', name: 'Ana', color: '#ff0000', connected: true },
      { id: 'b', name: 'Beto', color: '#00ff00', connected: true },
    ],
    score: { a: 2, b: 1 }, roundNumber: 3, deadline: null, rematchVotes: [], closesAt: 0,
  };

  it('ofrece Volver a jugar y Salir, independientes del chat', () => {
    const onRematch = vi.fn();
    const onLeave = vi.fn();
    render(<GameOverPanel room={room} over={{ winnerId: 'a', score: room.score, reason: 'normal' }} meId="a" onRematch={onRematch} onLeave={onLeave} />);
    expect(screen.getByText('¡Ganaste la partida!')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Volver a jugar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Salir de la sala' }));
    expect(onRematch).toHaveBeenCalled();
    expect(onLeave).toHaveBeenCalled();
  });

  it('tras votar muestra "esperando" y deshabilita la revancha; refleja el voto del rival', () => {
    const { rerender } = render(
      <GameOverPanel room={{ ...room, rematchVotes: ['a'] }} over={null} meId="a" onRematch={() => {}} onLeave={() => {}} />,
    );
    expect(screen.getByRole('button', { name: 'Esperando al rival…' })).toBeDisabled();
    rerender(<GameOverPanel room={{ ...room, rematchVotes: ['b'] }} over={null} meId="a" onRematch={() => {}} onLeave={() => {}} />);
    expect(screen.getByText('Tu rival quiere la revancha')).toBeInTheDocument();
  });
});
