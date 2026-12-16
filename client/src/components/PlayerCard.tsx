import { textColorFor } from '../lib/contrast';

interface Props {
  name: string;
  color: string;
  size?: 'sm' | 'md' | 'lg';
  /** Texto pequeño bajo el nombre (p. ej. "Tú", "Ya jugó") */
  caption?: string;
  dim?: boolean;
}

/** Carta con el nombre del jugador sobre su color. El texto elige negro/blanco según contraste. */
export function PlayerCard({ name, color, size = 'md', caption, dim }: Props) {
  return (
    <div
      className={`card card-${size}${dim ? ' card-dim' : ''}`}
      style={{ background: color, color: textColorFor(color) }}
      data-testid="player-card"
    >
      <span className="card-name">{name}</span>
      {caption && <span className="card-caption">{caption}</span>}
    </div>
  );
}
