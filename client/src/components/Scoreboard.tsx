import type { Player, RoomState } from '../../../shared/types';
import { es } from '../lib/i18n/es';
import { PlayerCard } from './PlayerCard';

interface Props {
  room: RoomState;
  meId: string;
  moved: string[];
}

export function Scoreboard({ room, meId, moved }: Props) {
  const wins = Math.ceil(room.config.rounds / 2);
  const slot = (p: Player | undefined) => {
    if (!p) return <div className="card card-md card-empty">{es.room.waiting}</div>;
    const caption = !p.connected
      ? es.room.disconnected
      : room.phase === 'playing' && moved.includes(p.id)
        ? p.id === meId ? es.room.moveSent : es.room.opponentMoved
        : p.id === meId ? es.room.you : undefined;
    return (
      <div className="score-slot">
        <PlayerCard name={p.name} color={p.color} caption={caption} dim={!p.connected} />
        <span className="score-num" aria-label={`${room.score[p.id] ?? 0} rondas ganadas`}>
          {room.score[p.id] ?? 0}
        </span>
      </div>
    );
  };
  const me = room.players.find((p) => p.id === meId);
  const other = room.players.find((p) => p.id !== meId);
  return (
    <section className="scoreboard" aria-label="Marcador">
      {slot(me)}
      <div className="score-mid">
        {room.roundNumber > 0 && <strong>{es.room.round(room.roundNumber)}</strong>}
        <small className="muted">{es.room.goal(wins)}</small>
      </div>
      {slot(other)}
    </section>
  );
}
