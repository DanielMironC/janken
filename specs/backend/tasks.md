# Backend: Tareas

Leyenda: cada tarea indica requerimientos cubiertos. Dependencias entre paréntesis.

## Fase 1: Base
- [x] **B1** Inicializar `server/` (TypeScript, Express, Socket.IO, zod, vitest, tsx), `GET /health`, `config.ts` con env. (BE-32, BE-33)
- [x] **B2** Crear `shared/types.ts` a partir de `shared/protocol.md` y `lib/schemas.ts` (zod por evento). (BE-31)
- [x] **B3** `sessionStore` + middleware de handshake + `guest:login` con validación de nombre y color, token, restauración. (BE-1, BE-2) (B2) _Sin middleware de handshake: la sesión se establece con `guest:login` (con o sin token); el resto de eventos exige sesión._
- [x] **B4** `roomManager` + `room:create` / `room:join` / `room:leave` + códigos únicos + sufijo de nombre y color único. (BE-3..9) (B3)
- [x] **B5** `lobby:subscribe` y difusión agrupada de `lobby:update`. (BE-7) (B4)

## Fase 2: Juego
- [x] **B6** `domain/game.ts` (`resolveRound`, fin de partida) con pruebas unitarias. (BE-12, BE-13, BE-15)
- [x] **B7** Clase `Room` con máquina de estados, `Clock` inyectable, `countdown` → `playing`. (BE-10) (B4, B6) _En lugar de un `Clock` inyectable, las pruebas usan los temporizadores falsos de Vitest._
- [x] **B8** `game:move`, ocultamiento de jugadas, `game:opponentMoved`, `game:roundResult`. (BE-11, BE-16) (B7)
- [x] **B9** Temporizador de ronda con timeout, anulaciones y límite de 2 anulaciones consecutivas. (BE-14) (B8)
- [x] **B10** `game:over`, marcador, pausa de `roundResult`. (BE-15) (B8)

## Fase 3: Chat y revancha
- [x] **B11** `chat:send` con validación, historial (100) y `chat:message`. (BE-24, BE-26, BE-27) (B4)
- [x] **B12** `rateLimiter` para chat y límite general por socket. (BE-25) (B11)
- [x] **B13** `game:rematch`, votos, reinicio; abandono = victoria del rival; limpieza de votos. (BE-17..19) (B10)

## Fase 4: Robustez
- [x] **B14** Temporizador de inactividad (3 min), `room:closing` a 2:30, `room:closed`, `dispose()` de timers, sala vacía. (BE-20..23) (B8, B11)
- [x] **B15** Desconexión y ventana de gracia de 30 s, `player:status`, reconexión con `room:state` + chat, reemplazo de socket duplicado. (BE-28..30) (B7, B11)
- [x] **B16** Pruebas de integración con dos clientes (partida completa, revancha, chat, inactividad, reconexión). (BE-36) (B1–B15)
- [~] **B17** Prueba de carga básica (100 salas / 200 conexiones) y ajuste. (BE-35) _Pendiente: sin prueba de carga._

## Fase 5: Despliegue
- [~] **B18** Dockerfile, variables de entorno, despliegue en Fly.io/Render/Railway con WebSockets y health check. (BE-32, BE-33) _Dockerfile escrito pero NO probado (el demonio de Docker estaba apagado); falta desplegar._
- [~] **B19** Logging estructurado y revisión final de seguridad (CORS, límites, validaciones). (BE-34) _Logs estructurados de sala hechos; falta revisión final de seguridad._

## Definición de hecho
- Pruebas unitarias e integración en verde (34 pruebas).
- Ningún evento revela la jugada del rival antes de `game:roundResult`.
- Sin timers colgados tras cerrar una sala (verificado en test).
