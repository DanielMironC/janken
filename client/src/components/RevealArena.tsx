import type { Player, RoundResultPayload } from '../../../shared/types';
import { es } from '../lib/i18n/es';
import { MOVE_ICON } from './icons/MoveIcons';

interface Props {
  result: RoundResultPayload;
  meId: string;
  players: Player[];
}

function message(r: RoundResultPayload, meId: string): string {
  if (r.reason === 'voided') return es.room.voided;
  if (r.reason === 'tie') return es.room.tie;
  const won = r.winnerId === meId;
  if (r.reason === 'timeout') return won ? es.room.theyTimeout : es.room.youTimeout;
  return won ? es.room.youWin : es.room.youLose;
}

export function RevealArena({ result, meId, players }: Props) {
  const me = players.find((p) => p.id === meId);
  const other = players.find((p) => p.id !== meId);
  const show = (p: Player | undefined, who: 'me' | 'op') => {
    const mv = p ? result.moves[p.id] : null;
    const Icon = mv ? MOVE_ICON[mv] : null;
    return (
      <div className={`reveal-move reveal-${who}${mv ? ` reveal-${mv}` : ''}`}>
        <span className="reveal-icon">{Icon ? <Icon /> : <span className="reveal-pending" aria-hidden>?</span>}</span>
        <span>{mv ? es.moves[mv] : '—'}</span>
      </div>
    );
  };
  return (
    <div className="reveal" aria-live="polite">
      <div className="reveal-row">
        {show(me, 'me')}
        <span className="reveal-vs" aria-hidden>vs</span>
        {show(other, 'op')}
      </div>
      <p className="reveal-msg">{message(result, meId)}</p>
    </div>
  );
}
