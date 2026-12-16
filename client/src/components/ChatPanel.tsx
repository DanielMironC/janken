import { useEffect, useRef, useState, type FormEvent } from 'react';
import { LIMITS, type ChatMessage } from '../../../shared/types';
import { es } from '../lib/i18n/es';
import { PlayerCard } from './PlayerCard';

interface Props {
  messages: ChatMessage[];
  meId: string;
  /** Devuelve un error legible o null si se envió */
  onSend: (text: string) => Promise<{ ok: boolean; rateLimited?: boolean; error?: string }>;
}

const hhmm = (ts: number) =>
  new Date(ts).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });

export function ChatPanel({ messages, meId, onSend }: Props) {
  const [text, setText] = useState('');
  const [cooldown, setCooldown] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const stick = useRef(true);

  useEffect(() => {
    const el = list.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (!t || cooldown) return;
    const r = await onSend(t);
    if (r.ok) {
      setText('');
      setError(null);
      stick.current = true;
    } else if (r.rateLimited) {
      setError(es.chat.rateLimited);
      setCooldown(true);
      setTimeout(() => {
        setCooldown(false);
        setError(null);
      }, 3000);
    } else {
      setError(r.error ?? null);
    }
  };

  return (
    <section className="chat" aria-label={es.chat.title}>
      <h3>{es.chat.title}</h3>
      <ul
        ref={list}
        className="chat-list"
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
        }}
      >
        {messages.length === 0 && <li className="muted">{es.chat.empty}</li>}
        {messages.map((m) => (
          <li key={m.id} className={`chat-msg${m.playerId === meId ? ' chat-mine' : ''}`}>
            <PlayerCard name={m.name} color={m.color} size="sm" />
            <span className="chat-text">{m.text}</span>
            <time className="chat-time">{hhmm(m.ts)}</time>
          </li>
        ))}
      </ul>
      <form className="chat-form" onSubmit={submit}>
        <input
          value={text}
          maxLength={LIMITS.chatMax}
          placeholder={es.chat.placeholder}
          aria-label={es.chat.placeholder}
          onChange={(e) => setText(e.target.value)}
          disabled={cooldown}
        />
        <span className="chat-count muted" aria-hidden>{text.length}/{LIMITS.chatMax}</span>
        <button className="btn" type="submit" disabled={cooldown || !text.trim()}>
          {es.chat.send}
        </button>
      </form>
      {error && <small className="hint error" role="alert">{error}</small>}
    </section>
  );
}
