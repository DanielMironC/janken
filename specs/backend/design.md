# Backend: Diseño

## Estructura propuesta
```
server/
├── src/
│   ├── index.ts              # arranque: Express + http + Socket.IO
│   ├── config.ts             # env: PORT, CLIENT_ORIGIN, constantes (3 min, 30 s…)
│   ├── socket/
│   │   ├── index.ts          # registro de handlers y middleware
│   │   ├── session.handlers.ts   # guest:login
│   │   ├── lobby.handlers.ts     # lobby:*
│   │   ├── room.handlers.ts      # room:create/join/leave
│   │   ├── game.handlers.ts      # game:move, game:rematch
│   │   └── chat.handlers.ts      # chat:send
│   ├── domain/
│   │   ├── game.ts           # reglas puras: resolveRound, isMatchOver
│   │   ├── room.ts           # clase Room: estado + transiciones
│   │   └── types.ts          # re-export de shared/types
│   ├── services/
│   │   ├── sessionStore.ts   # token -> Player, expiración
│   │   ├── roomManager.ts    # Map<code, Room>, creación, limpieza, resumen de lobby
│   │   └── rateLimiter.ts    # ventana deslizante por jugador
│   └── lib/
│       ├── schemas.ts        # zod por evento
│       ├── clock.ts          # abstracción de tiempo (inyectable en tests)
│       └── code.ts           # generador de códigos de sala
└── test/
```

## Principios
- **Dominio puro y testeable:** `domain/game.ts` no conoce sockets. `Room` recibe un `Clock` inyectable para tests con tiempo falso.
- **Handlers delgados:** validan con zod, localizan la sala/jugador, llaman al dominio, emiten.
- **Snapshots:** tras cada transición se emite `room:state` completo; los eventos específicos (`roundStart`, `roundResult`…) complementan para animaciones.

## Máquina de estados de la sala
```
waiting ──(2.º jugador)──▶ countdown ──(3 s)──▶ playing
   ▲                                              │
   │                              (2 jugadas | deadline)
   │                                              ▼
   │                                        roundResult ──(pausa 2.5 s)──▶ playing   (si no terminó)
   │                                              │
   │                                              ▼ (partida decidida)
   └──(sale uno)── gameOver ◀─────────────────────┘
                      │
                      └──(ambos rematch)──▶ countdown
```
- `roundResult` es una pausa corta para que el cliente anime la revelación antes de la siguiente ronda.
- Desde cualquier fase con 2 jugadores, abandono/desconexión > 30 s → `gameOver` (`forfeit`/`disconnect`).
- Con 1 jugador tras una salida: vuelve a `waiting`.

## Temporizadores por sala
| Timer | Duración | Se reinicia con | Efecto |
|---|---|---|---|
| `roundTimer` | `turnSeconds` | Inicio de ronda | Resuelve la ronda por timeout |
| `inactivityTimer` | 180 s | `game:move` válido, `chat:send` válido | Cierra la sala |
| `closingWarning` | 150 s | Igual que el anterior | Emite `room:closing` |
| `graceTimer` (por jugador) | 30 s | Desconexión | Aplica abandono |
| `countdownTimer` / `resultPause` | 3 s / 2.5 s | Transiciones | Avanza de fase |

`Room.dispose()` cancela todos; se llama al cerrar la sala (BE-23).

## Resolución de ronda
```ts
function resolveRound(a: Move | null, b: Move | null):
  { winner: 'a' | 'b' | null, reason: 'normal' | 'tie' | 'timeout' | 'voided' } {
  if (a === null && b === null) return { winner: null, reason: 'voided' };
  if (a === null) return { winner: 'b', reason: 'timeout' };
  if (b === null) return { winner: 'a', reason: 'timeout' };
  if (a === b) return { winner: null, reason: 'tie' };
  const beats = { rock: 'scissors', scissors: 'paper', paper: 'rock' };
  return beats[a] === b ? { winner: 'a', reason: 'normal' } : { winner: 'b', reason: 'normal' };
}
```
La partida termina cuando `wins >= ceil(rounds / 2)`.

## Sesiones y reconexión
- `sessionStore`: `token -> { playerId, name, color, roomCode?, lastSeen }`. Expira tras 1 h sin conexión.
- En el handshake, un middleware de Socket.IO lee el `token` (de `auth`) y adjunta el jugador al socket; sin token solo se permite `guest:login`.
- Al reconectar: reasociar socket a la room, enviar `room:state` + historial de chat.

## Inactividad
`Room.touchActivity()` solo se invoca desde `game:move` y `chat:send` aceptados. Reinicia `inactivityTimer` y `closingWarning` y actualiza `closesAt` (que viaja en `room:state`).

## Rate limiting y seguridad
- Ventana deslizante en memoria por `playerId` para `chat:send` (5/10 s). Límite general de eventos por socket (p. ej. 30/s) con desconexión ante abuso.
- Texto del chat: sin caracteres de control, longitud acotada; el escape HTML lo hace el cliente al renderizar (React lo hace por defecto).
- CORS y `origin` verificados en el handshake.

## Pruebas
- **Unitarias:** `resolveRound`, fin de partida por N, empates, timeouts, anulaciones, inactividad con reloj falso, ventana de gracia.
- **Integración:** dos clientes `socket.io-client` contra el servidor: crear → unirse → jugar partida completa → revancha → salir; chat con rate limit; cierre por inactividad con timers acelerados.
