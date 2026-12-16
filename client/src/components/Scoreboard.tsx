import type { RoomState } from '../../../shared/types';
import { es } from '../lib/i18n/es';
import { PlayerBadge } from './PlayerBadge';

interface Props {
  room: RoomState;
  meId: string;
  moved: string[];
}

export function Scoreboard({ room, meId, moved }: Props) {
  const winsTarget = Math.ceil(room.config.rounds / 2);
  const me = room.players.find((p) => p.id === meId);
  const other = room.players.find((p) => p.id !== meId);
  return (
    <section className="scoreboard" aria-label="Marcador">
      <PlayerBadge
        player={me}
        isMe
        phase={room.phase}
        hasMoved={!!me && moved.includes(me.id)}
        wins={me ? room.score[me.id] ?? 0 : 0}
        winsTarget={winsTarget}
      />
      <div className="score-mid">
        {room.roundNumber > 0 && <strong>{es.room.round(room.roundNumber)}</strong>}
        <small className="muted">{es.room.goal(winsTarget)}</small>
      </div>
      <PlayerBadge
        player={other}
        isMe={false}
        phase={room.phase}
        hasMoved={!!other && moved.includes(other.id)}
        wins={other ? room.score[other.id] ?? 0 : 0}
        winsTarget={winsTarget}
      />
    </section>
  );
}
