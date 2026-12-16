import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { LIMITS } from '../../../shared/types';
import { ColorPicker } from '../components/ColorPicker';
import { PlayerCard } from '../components/PlayerCard';
import { errorText } from '../lib/errors';
import { es } from '../lib/i18n/es';
import { DEFAULT_COLOR } from '../lib/palette';
import { loginAsGuest } from '../state/session';
import { loadProfile } from '../state/socket';
import { pushToast, useStore } from '../state/store';

export function EntryPage() {
  const me = useStore((s) => s.me);
  const ready = useStore((s) => s.ready);
  const navigate = useNavigate();
  const profile = loadProfile();
  const [name, setName] = useState(profile?.name ?? '');
  const [color, setColor] = useState(profile?.color ?? DEFAULT_COLOR);
  const [busy, setBusy] = useState(false);

  if (!ready) return <p className="center muted">{es.connecting}</p>;
  if (me) return <Navigate to="/lobby" replace />;

  const clean = name.replace(/\s+/g, ' ').trim();
  const valid = clean.length >= LIMITS.nameMin && clean.length <= LIMITS.nameMax;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    const r = await loginAsGuest(clean, color);
    setBusy(false);
    if (r.ok) navigate(r.room ? `/sala/${r.room.code}` : '/lobby', { replace: true });
    else pushToast(errorText(r), 'error');
  };

  return (
    <main className="panel entry">
      <h1>{es.entry.title}</h1>
      <p className="muted">{es.entry.subtitle}</p>
      <form onSubmit={submit}>
        <label className="field">
          <span>{es.entry.nameLabel}</span>
          <input
            value={name}
            maxLength={LIMITS.nameMax}
            placeholder={es.entry.namePlaceholder}
            autoFocus
            autoComplete="nickname"
            onChange={(e) => setName(e.target.value)}
            aria-invalid={name.length > 0 && !valid}
          />
          <small className={`hint${name.length > 0 && !valid ? ' error' : ''}`}>{es.entry.nameHint}</small>
        </label>

        <div className="field">
          <span>{es.entry.colorLabel}</span>
          <ColorPicker value={color} onChange={setColor} label={es.entry.colorLabel} />
        </div>

        <div className="field preview">
          <span className="muted">{es.entry.preview}</span>
          <PlayerCard name={clean || es.entry.namePlaceholder.replace('Ej. ', '')} color={color} size="lg" />
        </div>

        <button className="btn btn-primary btn-block" disabled={!valid || busy}>
          {busy ? es.entry.submitting : es.entry.submit}
        </button>
      </form>
    </main>
  );
}
