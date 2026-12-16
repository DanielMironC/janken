import { useEffect, useRef } from 'react';
import type { GameOverPayload, RoomState } from '../../../shared/types';
import { es } from '../lib/i18n/es';

interface Props {
  room: RoomState;
  over: GameOverPayload | null;
  meId: string;
  onRematch: () => void;
  onLeave: () => void;
}

export function GameOverPanel({ room, over, meId, onRematch, onLeave }: Props) {
  const voted = room.rematchVotes.includes(meId);
  const opponentVoted = room.rematchVotes.some((id) => id !== meId);
  const rematchBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => rematchBtn.current?.focus(), []);

  const title = !over || over.winnerId === null
    ? es.room.drawGame
    : over.winnerId === meId ? es.room.youWinGame : es.room.youLoseGame;

  return (
    <div className="gameover">
      <h2 aria-live="polite">{title}</h2>
      <p className="muted">
        {room.players.map((p) => `${p.name} ${room.score[p.id] ?? 0}`).join(' · ')}
      </p>
      {opponentVoted && !voted && <p className="notice">{es.room.rematchOpponent}</p>}
      {/* Estas acciones son independientes del chat */}
      <div className="actions">
        <button
          ref={rematchBtn}
          className="btn btn-primary"
          onClick={onRematch}
          disabled={voted || room.players.length < 2}
        >
          {voted ? es.room.rematchWaiting : es.room.rematch}
        </button>
        <button className="btn btn-danger" onClick={onLeave}>
          {es.room.leave}
        </button>
      </div>
    </div>
  );
}
