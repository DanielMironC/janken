import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import type { RoomConfig } from '../../../shared/types';
import { CreateRoomDialog } from '../components/CreateRoomDialog';
import { PlayerCard } from '../components/PlayerCard';
import { RoomList } from '../components/RoomList';
import { errorText } from '../lib/errors';
import { es } from '../lib/i18n/es';
import { api } from '../state/api';
import { logout } from '../state/session';
import { applyRoomState, pushToast, useStore } from '../state/store';

export function LobbyPage() {
  const me = useStore((s) => s.me)!;
  const rooms = useStore((s) => s.lobby);
  const connection = useStore((s) => s.connection);
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState('');

  // Suscripción en vivo; se repite al reconectar
  useEffect(() => {
    if (connection !== 'connected') return;
    let cancelled = false;
    void api.subscribeLobby().then((r) => {
      if (!cancelled && r.ok) useStore.setState({ lobby: r.rooms });
    });
    return () => {
      cancelled = true;
      api.unsubscribeLobby();
    };
  }, [connection]);

  const create = async (config: RoomConfig) => {
    setBusy(true);
    const r = await api.createRoom(config);
    setBusy(false);
    if (!r.ok) return pushToast(errorText(r), 'error');
    applyRoomState(r.room);
    useStore.setState({ chat: r.chat });
    navigate(`/sala/${r.room.code}`);
  };

  const joinByCode = (e: FormEvent) => {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (c) navigate(`/sala/${c}`);
  };

  return (
    <main className="panel lobby">
      <header className="lobby-head">
        <div>
          <h1>{es.lobby.title}</h1>
          <div className="who">
            <PlayerCard name={me.name} color={me.color} size="sm" />
            <button className="link" onClick={logout}>Cambiar nombre</button>
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => setCreating(true)}>
          {es.lobby.create}
        </button>
      </header>

      <RoomList rooms={rooms} onJoin={(c) => navigate(`/sala/${c}`)} />

      <form className="join-code" onSubmit={joinByCode}>
        <input
          value={code}
          maxLength={10}
          placeholder={es.lobby.codePlaceholder}
          aria-label={es.lobby.joinByCode}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
        />
        <button className="btn" disabled={!code.trim()}>{es.lobby.joinByCode}</button>
      </form>

      {creating && (
        <CreateRoomDialog
          defaultName={`Sala de ${me.name}`.slice(0, 24)}
          busy={busy}
          onCreate={create}
          onCancel={() => setCreating(false)}
        />
      )}
    </main>
  );
}
