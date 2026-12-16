# Frontend: Diseño

## Estructura propuesta
```
client/
├── src/
│   ├── main.tsx
│   ├── App.tsx                  # router + proveedor de socket y estado
│   ├── routes/
│   │   ├── EntryPage.tsx        # nombre + color + vista previa de carta
│   │   ├── LobbyPage.tsx        # lista de salas, crear sala
│   │   └── RoomPage.tsx         # sala completa (juego + chat)
│   ├── components/
│   │   ├── PlayerCard.tsx       # carta con nombre y color
│   │   ├── ColorPicker.tsx
│   │   ├── RoomList.tsx / RoomListItem.tsx
│   │   ├── CreateRoomDialog.tsx
│   │   ├── Scoreboard.tsx
│   │   ├── MoveButtons.tsx
│   │   ├── RoundTimer.tsx
│   │   ├── RevealArena.tsx      # animación de revelación
│   │   ├── GameOverPanel.tsx    # Volver a jugar / Salir
│   │   ├── ChatPanel.tsx
│   │   ├── ConnectionBadge.tsx
│   │   ├── InactivityBanner.tsx
│   │   └── Toasts.tsx
│   ├── state/
│   │   ├── socket.ts            # cliente Socket.IO tipado (singleton)
│   │   ├── SocketProvider.tsx   # conexión, login, reconexión
│   │   ├── store.ts             # estado global (Zustand o useReducer + context)
│   │   └── handlers.ts          # registra eventos del servidor -> store
│   ├── hooks/
│   │   ├── useCountdown.ts      # a partir de deadline + offset de reloj
│   │   └── useHotkeys.ts
│   ├── lib/
│   │   ├── contrast.ts          # luminancia y color de texto
│   │   ├── errors.ts            # ErrorCode -> mensaje
│   │   └── i18n/es.ts
│   └── styles/
└── test/
```
Los tipos se importan de `shared/types.ts` (mismo archivo que usa el servidor).

## Rutas
| Ruta | Pantalla | Guardia |
|---|---|---|
| `/` | Entrada | Si hay sesión válida, redirige a `/lobby` |
| `/lobby` | Lobby | Requiere sesión |
| `/sala/:code` | Sala | Requiere sesión; si no está en la sala, intenta `room:join` |

## Estado global (`store.ts`)
```ts
interface AppState {
  connection: 'connected' | 'reconnecting' | 'disconnected';
  clockOffset: number;           // serverTime - Date.now() medido en login
  me: Player | null;
  token: string | null;
  lobby: RoomSummary[];
  room: RoomState | null;
  chat: ChatMessage[];
  lastRound: RoundResultPayload | null;   // para animación de revelación
  myMove: Move | null;           // local, para marcar "jugada enviada"
  closing: { closesAt: number } | null;
  toasts: Toast[];
}
```
- `room:state` **reemplaza** `room`; los eventos específicos actualizan solo `lastRound`, `myMove`, `closing`, etc.
- `myMove` se limpia en cada `game:roundStart`.

## Flujos clave

### Entrada
`EntryPage` → `guest:login` → guarda token → `navigate('/lobby')`. Al cargar la app, si existe token se intenta restaurar; si falla se limpia.

### Lobby
`lobby:subscribe` al montar, `unsubscribe` al desmontar. `CreateRoomDialog` → `room:create` → navega a `/sala/:code`.

### Sala
- `phase` dirige la UI:
  - `waiting`: carta propia + hueco "Esperando rival…" + código/enlace copiable.
  - `countdown`: cuenta 3-2-1.
  - `playing`: `MoveButtons` + `RoundTimer`.
  - `roundResult`: `RevealArena` con ambas jugadas y resultado.
  - `gameOver`: `GameOverPanel` (Volver a jugar / Salir) con el chat aún visible.
- `ChatPanel` vive en un layout lateral (escritorio) o plegable bajo el juego (móvil) y no depende de `phase`.

### Temporizador (`useCountdown`)
```ts
// remaining = deadline - (Date.now() + clockOffset)
// actualizar con requestAnimationFrame/intervalo de 100 ms, detener en 0
```
El cliente **solo muestra**; el servidor decide el timeout. Al llegar a 0 los botones se deshabilitan localmente, aunque la resolución espera `game:roundResult`.

### Inactividad
`InactivityBanner` aparece con `room:closing` y se oculta cuando `room.closesAt > closing.closesAt` (hubo actividad). `room:closed` → toast + navegar a `/lobby`.

### Reconexión
Socket.IO reconecta solo; `SocketProvider` reenvía `guest:login` con el token al evento `connect` y, si había sala, el servidor responde con `room:state` + historial. `ConnectionBadge` refleja el estado; durante `reconnecting` se deshabilitan las acciones.

## Carta del jugador (`PlayerCard`)
- Fondo = color del jugador; texto = negro o blanco según `contrast.ts` (luminancia relativa, umbral para ratio ≥ 4.5).
- Variantes: grande (sala), mini (chat), con indicador de desconexión y de "ya jugó".

## UI y estilo
- CSS Modules o Tailwind (a elegir al inicio; por defecto Tailwind por rapidez).
- Animaciones con CSS; se desactivan con `prefers-reduced-motion`.
- Layout móvil primero: columna única; en ≥ 900 px, juego a la izquierda y chat a la derecha.

## Accesibilidad
- Botones de jugada con `aria-label`, atajos 1/2/3.
- `aria-live="polite"` para resultado de ronda; la cuenta regresiva anuncia solo los hitos (10 s, 5 s, 0).
- Foco gestionado al cambiar de fase (p. ej. al botón "Volver a jugar").

## Pruebas
- **Unitarias:** `contrast.ts`, `useCountdown` (reloj falso), reducers/handlers del store.
- **Componentes (Testing Library):** `MoveButtons`, `GameOverPanel`, `ChatPanel` (límite, escape, rate limit), `CreateRoomDialog` (validaciones).
- **E2E (Playwright):** dos contextos de navegador: entrar → crear/unirse → partida completa → revancha → salir; chat en vivo; cierre por inactividad con tiempos reducidos por variable de entorno del servidor.
