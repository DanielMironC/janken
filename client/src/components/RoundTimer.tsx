import { useCountdown } from '../hooks/useCountdown';

interface Props {
  deadline: number | null;
  turnSeconds: number;
  clockOffset: number;
}

export function RoundTimer({ deadline, turnSeconds, clockOffset }: Props) {
  const remaining = useCountdown(deadline, clockOffset);
  if (remaining === null) return null;
  const secs = Math.ceil(remaining / 1000);
  const pct = Math.min(100, (remaining / (turnSeconds * 1000)) * 100);
  const urgent = secs <= 5;
  // Solo se anuncian los hitos para no saturar a lectores de pantalla
  const announce = secs === 10 || secs === 5 || secs === 0 ? `${secs} segundos` : '';
  return (
    <div className={`timer${urgent ? ' timer-urgent' : ''}`}>
      <div className="timer-bar" aria-hidden>
        <div className="timer-fill" style={{ width: `${pct}%` }} />
      </div>
      <span className="timer-num" aria-hidden>{secs}s</span>
      <span className="sr-only" aria-live="polite">{announce}</span>
    </div>
  );
}
