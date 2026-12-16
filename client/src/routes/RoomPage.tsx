import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { LIMITS, type Move } from '../../../shared/types';
import { ChatPanel } from '../components/ChatPanel';
import { ColorPicker } from '../components/ColorPicker';
import { GameOverPanel } from '../components/GameOverPanel';
import { InactivityBanner } from '../components/InactivityBanner';
import { MoveButtons } from '../components/MoveButtons';
import { RevealArena } from '../components/RevealArena';
import { RoundTimer } from '../components/RoundTimer';
import { Scoreboard } from '../components/Scoreboard';
import { useCountdown } from '../hooks/useCountdown';
import { errorText } from '../lib/errors';
import { es } from '../lib/i18n/es';
import { DEFAULT_COLOR } from '../lib/palette';
import { api } from '../state/api';
import { applyRoomState, clearRoom, pushToast, useStore } from '../state/store';

/** Cuenta 3-2-1 local mientras el servidor está en `countdown`. */
function CountdownNumber() {
  const [left, setLeft] = useState(Math.round(LIMITS.countdownMs / 1000));
  useEffect(() => {
    const id = setInterval(() => setLeft((n) => Math.max(1, n - 1)), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="stage-center">
      <p className="muted">{es.room.countdown}</p>
      <div className="big-number" aria-live="polite">{left}</div>
    </div>
  );
}

function PlayingStage() {
  const room = useStore((s) => s.room)!;
  const myMove = useStore((s) => s.myMove);
  const offset = useStore((s) => s.clockOffset);
  const connection = useStore((s) => s.connection);
  const remaining = useCountdown(room.deadline, offset);

  const send = useCallback(
    async (m: Move) => {
      if (useStore.getState().myMove) return;
      useStore.setState({ myMove: m });
      const r = await api.move(m);
      if (!r.ok) {
        // ALREADY_MOVED: la jugada previa quedó registrada; otros errores permiten reintentar
        if (r.code !== 'ALREADY_MOVED') useStore.setState({ myMove: null });
        pushToast(errorText(r), 'error');
      }
    },
    [],
  );

  const disabled = myMove !== null || connection !== 'connected' || (remaining !== null && remaining <= 0);
  return (
    <div className="stage-center">
      <RoundTimer deadline={room.deadline} turnSeconds={room.config.turnSeconds} clockOffset={offset} />
      <p className="muted" aria-live="polite">
        {myMove ? es.room.moveSentLong : es.room.pickMove}
      </p>
      <MoveButtons disabled={disabled} selected={myMove} onMove={send} />
    </div>
  );
}

export function RoomPage() {
  const { code = '' } = useParams();
  const navigate = useNavigate();
  const me = useStore((s) => s.me)!;
  const room = useStore((s) => s.room);
  const chat = useStore((s) => s.chat);
  const lastRound = useStore((s) => s.lastRound);
  const lastOver = useStore((s) => s.lastOver);
  const moved = useStore((s) => s.moved);
  const closing = useStore((s) => s.closing);
  const offset = useStore((s) => s.clockOffset);

  const [colorPrompt, setColorPrompt] = useState(false);
  const [color, setColor] = useState(me.color || DEFAULT_COLOR);
  const [joining, setJoining] = useState(false);
  const attempted = useRef<string | null>(null);
  const wasIn = useRef(false);

  const tryJoin = useCallback(
    async (pickedColor?: string) => {
      setJoining(true);
      const r = await api.joinRoom(code.toUpperCase(), pickedColor);
      setJoining(false);
      if (r.ok) {
        setColorPrompt(false);
        if (pickedColor) useStore.setState((s) => ({ me: s.me ? { ...s.me, color: pickedColor } : s.me }));
        applyRoomState(r.room);
        useStore.setState({ chat: r.chat });
        return;
      }
      if (r.code === 'COLOR_TAKEN') return setColorPrompt(true);
      pushToast(r.code === 'ROOM_NOT_FOUND' ? es.notFound : errorText(r), 'error');
      navigate('/lobby', { replace: true });
    },
    [code, navigate],
  );

  // Entrar a la sala del enlace si todavía no estamos en ella
  useEffect(() => {
    if (room) {
      wasIn.current = true;
      if (room.code !== code.toUpperCase()) navigate(`/sala/${room.code}`, { replace: true });
      return;
    }
    if (wasIn.current) {
      // La sala se cerró (inactividad, etc.): de vuelta al lobby
      navigate('/lobby', { replace: true });
      return;
    }
    if (attempted.current === code) return;
    attempted.current = code;
    void tryJoin();
  }, [room, code, navigate, tryJoin]);

  const leave = async () => {
    const inGame = room && ['countdown', 'playing', 'roundResult'].includes(room.phase) && room.players.length === 2;
    if (inGame && !window.confirm(es.room.leaveConfirm)) return;
    await api.leaveRoom();
    wasIn.current = false;
    clearRoom();
    navigate('/lobby', { replace: true });
  };

  const rematch = async () => {
    const r = await api.rematch();
    if (!r.ok) pushToast(errorText(r), 'error');
  };

  const sendChat = useCallback(async (text: string) => {
    const r = await api.chat(text);
    if (r.ok) return { ok: true };
    return { ok: false, rateLimited: r.code === 'RATE_LIMITED', error: errorText(r) };
  }, []);

  const copyLink = async () => {
    await navigator.clipboard?.writeText(`${location.origin}/sala/${code.toUpperCase()}`);
    pushToast(es.room.copied);
  };

  if (colorPrompt) {
    return (
      <main className="panel entry">
        <h2>{es.room.colorTakenTitle}</h2>
        <p className="muted">{es.room.colorTakenBody}</p>
        <ColorPicker value={color} onChange={setColor} />
        <div className="actions">
          <button className="btn btn-ghost" onClick={() => navigate('/lobby')}>{es.create.cancel}</button>
          <button className="btn btn-primary" disabled={joining} onClick={() => tryJoin(color)}>
            {es.room.join}
          </button>
        </div>
      </main>
    );
  }
  if (!room) return <p className="center muted">{es.connecting}</p>;

  const opponent = room.players.find((p) => p.id !== me.id);
  const ownerLeft = room.phase === 'waiting' && lastOver && lastOver.winnerId === me.id &&
    (lastOver.reason === 'forfeit' || lastOver.reason === 'disconnect');

  return (
    <main className="room">
      <header className="room-head">
        <div>
          <h1>{room.config.name}</h1>
          <span className="muted">
            {es.lobby.rounds(room.config.rounds)} · {es.lobby.turn(room.config.turnSeconds)} · {es.room.code}{' '}
            <code>{room.code}</code>
          </span>
        </div>
        <div className="actions">
          <button className="btn btn-ghost" onClick={copyLink}>{es.room.copyLink}</button>
          {room.phase !== 'gameOver' && (
            <button className="btn btn-danger" onClick={leave}>{es.room.leave}</button>
          )}
        </div>
      </header>

      {closing && <InactivityBanner closesAt={closing.closesAt} clockOffset={offset} />}

      <div className="room-grid">
        <section className="game">
          <Scoreboard room={room} meId={me.id} moved={moved} />

          <div className="stage" data-phase={room.phase}>
            {room.phase === 'waiting' && (
              <div className="stage-center">
                {ownerLeft && (
                  <p className="notice">
                    {lastOver!.reason === 'forfeit' ? es.room.forfeitWin : es.room.disconnectWin}{' '}
                    {es.room.opponentLeft}
                  </p>
                )}
                <p className="big-text">{es.room.waiting}</p>
                <p className="muted">{es.room.shareHint}</p>
              </div>
            )}
            {room.phase === 'countdown' && <CountdownNumber />}
            {room.phase === 'playing' && <PlayingStage />}
            {room.phase === 'roundResult' && lastRound && (
              <RevealArena result={lastRound} meId={me.id} players={room.players} />
            )}
            {room.phase === 'gameOver' && (
              <>
                {lastRound && <RevealArena result={lastRound} meId={me.id} players={room.players} />}
                <GameOverPanel room={room} over={lastOver} meId={me.id} onRematch={rematch} onLeave={leave} />
              </>
            )}
          </div>
          {opponent && !opponent.connected && (
            <p className="notice">{opponent.name}: {es.room.disconnected.toLowerCase()}. Esperando que regrese…</p>
          )}
        </section>

        <ChatPanel messages={chat} meId={me.id} onSend={sendChat} />
      </div>
    </main>
  );
}
