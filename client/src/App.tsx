import { useEffect } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { ConnectionBadge } from './components/ConnectionBadge';
import { Toasts } from './components/Toasts';
import { es } from './lib/i18n/es';
import { EntryPage } from './routes/EntryPage';
import { LobbyPage } from './routes/LobbyPage';
import { RoomPage } from './routes/RoomPage';
import { startSocket } from './state/session';
import { useStore } from './state/store';

function RequireSession() {
  const ready = useStore((s) => s.ready);
  const me = useStore((s) => s.me);
  if (!ready) return <p className="center muted">{es.connecting}</p>;
  if (!me) return <Navigate to="/" replace />;
  return <Outlet />;
}

function Layout() {
  return (
    <div className="app">
      <div className="topbar">
        <span className="brand">JANKEN ARCADE</span>
        <ConnectionBadge />
      </div>
      <Outlet />
      <Toasts />
    </div>
  );
}

export function App() {
  useEffect(() => {
    startSocket();
  }, []);
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<EntryPage />} />
          <Route element={<RequireSession />}>
            <Route path="/lobby" element={<LobbyPage />} />
            <Route path="/sala/:code" element={<RoomPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
