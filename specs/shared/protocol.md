# Contrato compartido: protocolo WebSocket

Transporte: **Socket.IO** sobre WebSocket. Todos los payloads se validan en el servidor con `zod`. Los tipos viven en un paquete/carpeta compartida (`shared/types.ts`) importada por ambos lados.

## Tipos base
```ts
type Move = 'rock' | 'paper' | 'scissors';

interface Player {
  id: string;          // id de sesión (no el token)
  name: string;        // 2–16 chars, ya con sufijo si hay duplicado
  color: string;       // hex "#RRGGBB"
  connected: boolean;
}

interface RoomConfig {
  name: string;        // 3–24
  rounds: 1 | 3 | 5 | 7;       // mejor de N
  turnSeconds: number; // 5–30, default 15
}

type RoomPhase = 'waiting' | 'countdown' | 'playing' | 'roundResult' | 'gameOver';

interface RoomSummary {            // para el lobby
  code: string;
  name: string;
  creator: string;
  players: number;                 // 1 | 2
  config: RoomConfig;
}

interface RoomState {              // vista completa de una sala para sus jugadores
  code: string;
  config: RoomConfig;
  phase: RoomPhase;
  players: Player[];
  score: Record<string, number>;   // playerId -> rondas ganadas
  roundNumber: number;
  deadline: number | null;         // epoch ms del servidor; null si no hay ronda activa
  rematchVotes: string[];          // playerIds que pidieron revancha
  closesAt: number;                // epoch ms de cierre por inactividad
}

interface ChatMessage {
  id: string;
  playerId: string;
  name: string;
  color: string;
  text: string;                    // máx. 200
  ts: number;
}

type ErrorCode =
  | 'INVALID_PAYLOAD' | 'NAME_INVALID' | 'COLOR_TAKEN' | 'ROOM_NOT_FOUND'
  | 'ROOM_FULL' | 'NOT_IN_ROOM' | 'RATE_LIMITED' | 'INVALID_PHASE'
  | 'ALREADY_MOVED' | 'SESSION_EXPIRED';
```

## Cliente → Servidor
| Evento | Payload | Ack | Notas |
|---|---|---|---|
| `guest:login` | `{ name, color, token? }` | `{ ok, token, player }` o error | Con `token` válido restaura la sesión (RF-10) |
| `lobby:subscribe` | `{}` | `{ rooms: RoomSummary[] }` | Empieza a recibir `lobby:update` |
| `lobby:unsubscribe` | `{}` | | |
| `room:create` | `{ config: RoomConfig }` | `{ ok, room: RoomState }` | El creador entra automáticamente |
| `room:join` | `{ code, color? }` | `{ ok, room }` o `ROOM_FULL`/`COLOR_TAKEN` | `color` opcional para resolver conflicto |
| `room:leave` | `{}` | `{ ok }` | Abandono en partida = derrota |
| `game:move` | `{ move: Move }` | `{ ok }` | Solo en fase `playing`, una vez por ronda |
| `game:rematch` | `{}` | `{ ok }` | Solo en `gameOver` |
| `chat:send` | `{ text }` | `{ ok }` | Independiente del flujo de juego |

## Servidor → Cliente
| Evento | Payload | Cuándo |
|---|---|---|
| `lobby:update` | `{ rooms: RoomSummary[] }` | Cambia cualquier sala abierta |
| `room:state` | `RoomState` | Cualquier cambio de estado de la sala (snapshot completo) |
| `game:roundStart` | `{ roundNumber, deadline }` | Inicia cada ronda (`deadline` en reloj del servidor) |
| `game:opponentMoved` | `{ playerId }` | Un jugador jugó (sin revelar la jugada) |
| `game:roundResult` | `{ roundNumber, moves: Record<playerId, Move\|null>, winnerId: string\|null, reason: 'normal'\|'tie'\|'timeout'\|'voided' }` | Fin de ronda |
| `game:over` | `{ winnerId, score, reason: 'normal'\|'forfeit'\|'disconnect' }` | Fin de partida |
| `chat:message` | `ChatMessage` | Mensaje válido en la sala |
| `room:closing` | `{ closesAt }` | 30 s antes del cierre por inactividad |
| `room:closed` | `{ reason: 'inactivity'\|'empty' }` | Sala cerrada |
| `player:status` | `{ playerId, connected }` | Desconexión o reconexión |
| `error` | `{ code: ErrorCode, message }` | Rechazo de un evento sin ack |

## Reglas del contrato
1. **El servidor nunca envía la jugada del rival** antes de `game:roundResult`.
2. `deadline` es epoch ms del servidor. El cliente calcula el desfase con `serverTime` devuelto en el ack de `guest:login` y lo usa para corregir su cuenta regresiva.
3. `room:state` es un snapshot idempotente; el cliente puede reemplazar su estado local con él en cualquier momento (clave para reconexión).
4. Todo evento con ack responde `{ ok: true, ... }` o `{ ok: false, code, message }`.
5. Los eventos de `chat:*` y `game:*` son independientes: una falla de uno no afecta al otro.
6. Cambios incompatibles del contrato requieren actualizar este archivo antes del código.
