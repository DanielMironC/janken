import { useEffect, useRef, useState, type FormEvent } from 'react';
import { LIMITS, type RoomConfig, type RoundsOption } from '../../../shared/types';
import { es } from '../lib/i18n/es';

interface Props {
  defaultName: string;
  busy?: boolean;
  onCreate: (config: RoomConfig) => void;
  onCancel: () => void;
}

export function CreateRoomDialog({ defaultName, busy, onCreate, onCancel }: Props) {
  const [name, setName] = useState(defaultName);
  const [rounds, setRounds] = useState<RoundsOption>(3);
  const [turn, setTurn] = useState<number>(LIMITS.turnDefault);
  const first = useRef<HTMLInputElement>(null);

  useEffect(() => {
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  const clean = name.replace(/\s+/g, ' ').trim();
  const nameOk = clean.length >= LIMITS.roomNameMin && clean.length <= LIMITS.roomNameMax;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (nameOk && !busy) onCreate({ name: clean, rounds, turnSeconds: turn });
  };

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <form className="dialog" role="dialog" aria-modal="true" aria-labelledby="create-title" onSubmit={submit}>
        <h2 id="create-title">{es.create.title}</h2>

        <label className="field">
          <span>{es.create.name}</span>
          <input
            ref={first}
            value={name}
            maxLength={LIMITS.roomNameMax}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={!nameOk}
          />
          {!nameOk && <small className="hint error">{es.create.nameHint}</small>}
        </label>

        <fieldset className="field">
          <legend>{es.create.rounds}</legend>
          <div className="segmented">
            {LIMITS.roundsOptions.map((n) => (
              <label key={n} className={`seg${rounds === n ? ' seg-on' : ''}`}>
                <input type="radio" name="rounds" checked={rounds === n} onChange={() => setRounds(n)} />
                {es.lobby.rounds(n)}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="field">
          <span>
            {es.create.turn}: <strong>{turn} s</strong>
          </span>
          <input
            type="range"
            min={LIMITS.turnMin}
            max={LIMITS.turnMax}
            step={1}
            value={turn}
            onChange={(e) => setTurn(Number(e.target.value))}
          />
        </label>

        <div className="actions">
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            {es.create.cancel}
          </button>
          <button type="submit" className="btn btn-primary" disabled={!nameOk || busy}>
            {es.create.submit}
          </button>
        </div>
      </form>
    </div>
  );
}
