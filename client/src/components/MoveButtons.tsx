import { useMemo } from 'react';
import type { Move } from '../../../shared/types';
import { useHotkeys } from '../hooks/useHotkeys';
import { es } from '../lib/i18n/es';
import { MOVE_ICON } from './icons/MoveIcons';

export { MOVE_ICON };

interface Props {
  disabled: boolean;
  selected: Move | null;
  onMove: (m: Move) => void;
}

export function MoveButtons({ disabled, selected, onMove }: Props) {
  const keys = useMemo(
    () => ({
      '1': () => onMove('rock'), r: () => onMove('rock'),
      '2': () => onMove('paper'), p: () => onMove('paper'),
      '3': () => onMove('scissors'), s: () => onMove('scissors'),
    }),
    [onMove],
  );
  useHotkeys(keys, !disabled);

  const items: Array<[Move, string]> = [['rock', '1'], ['paper', '2'], ['scissors', '3']];
  return (
    <div className="moves" role="group" aria-label={es.room.pickMove}>
      {items.map(([m, k]) => {
        const Icon = MOVE_ICON[m];
        return (
          <button
            key={m}
            className={`move move-${m}${selected === m ? ' move-on' : ''}`}
            disabled={disabled}
            aria-pressed={selected === m}
            aria-label={`${es.moves[m]} (tecla ${k})`}
            onClick={() => onMove(m)}
          >
            <span className="move-icon"><Icon /></span>
            <span>{es.moves[m]}</span>
            <kbd aria-hidden>{k}</kbd>
          </button>
        );
      })}
    </div>
  );
}
