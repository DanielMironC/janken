import type { CSSProperties } from 'react';
import type { Player, RoomPhase } from '../../../shared/types';
import { es } from '../lib/i18n/es';
import { pixelShades } from '../lib/contrast';

interface Props {
  player: Player | undefined;
  isMe: boolean;
  phase: RoomPhase;
  hasMoved: boolean;
  wins: number;
  winsTarget: number;
}

/** Punto de estado + label: conectado/listo, eligiendo (rival, con cursor parpadeante) o desconectado. */
function statusOf(player: Player, isMe: boolean, phase: RoomPhase, hasMoved: boolean) {
  if (!player.connected) return { kind: 'offline' as const, label: es.room.disconnected };
  if (phase === 'playing') {
    if (hasMoved) return { kind: 'online' as const, label: isMe ? es.room.moveSent : es.room.opponentMoved };
    if (!isMe) return { kind: 'pending' as const, label: es.room.choosing };
  }
  return { kind: 'online' as const, label: isMe ? es.room.you : '' };
}

/** Card de jugador del design system: avatar con el color propio, estado y "pips" de rondas ganadas. */
export function PlayerBadge({ player, isMe, phase, hasMoved, wins, winsTarget }: Props) {
  if (!player) {
    return (
      <div className="player-card player-card--empty">
        <span className="muted">{es.room.waiting}</span>
      </div>
    );
  }

  const { c1, c2, c3, c4 } = pixelShades(player.color);
  const style = {
    '--pc-c1': c1, '--pc-c2': c2, '--pc-c3': c3, '--pc-c4': c4,
    '--pc-glow': `${player.color}80`,
  } as CSSProperties;
  const initials = player.name.trim().slice(0, 2).toUpperCase();
  const status = statusOf(player, isMe, phase, hasMoved);
  const pips = Array.from({ length: winsTarget }, (_, i) => i < wins);

  return (
    <div className={`player-card${player.connected ? '' : ' player-card--offline'}`} style={style} data-testid="player-badge">
      <div className="player-avatar">{initials}</div>
      <div className="player-info">
        <div className="player-name">{player.name}{isMe ? ` (${es.room.you.toLowerCase()})` : ''}</div>
        <div className="player-status">
          <span className={`status-dot status-dot--${status.kind}`} />
          {status.label && (
            <span>
              {status.label}
              {status.kind === 'pending' && <span className="blink-cursor">_</span>}
            </span>
          )}
        </div>
        <div className="pips" aria-label={`${wins} de ${winsTarget} rondas ganadas`}>
          {pips.map((won, i) => (
            <span key={i} className={`pip${won ? ' pip--won' : ''}`} />
          ))}
        </div>
      </div>
    </div>
  );
}
