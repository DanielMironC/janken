import type { RoomSummary } from '../../../shared/types';
import { es } from '../lib/i18n/es';

interface Props {
  rooms: RoomSummary[] | null;
  onJoin: (code: string) => void;
}

export function RoomList({ rooms, onJoin }: Props) {
  if (rooms === null) return <p className="muted">{es.lobby.loading}</p>;
  if (rooms.length === 0) return <p className="muted empty">{es.lobby.empty}</p>;
  return (
    <ul className="rooms">
      {rooms.map((r) => {
        const full = r.players >= 2;
        return (
          <li key={r.code} className="room-item">
            <div className="room-info">
              <strong>{r.name}</strong>
              <span className="muted">
                {es.lobby.by} {r.creator} · {es.lobby.rounds(r.config.rounds)} · {es.lobby.turn(r.config.turnSeconds)}
              </span>
            </div>
            <span className="occupancy" aria-label={`${r.players} de 2 jugadores`}>
              {r.players}/2
            </span>
            <button className="btn" disabled={full} onClick={() => onJoin(r.code)}>
              {full ? es.lobby.full : es.lobby.join}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
