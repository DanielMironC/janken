# Frontend: Tareas

Dependencias entre paréntesis. El front puede avanzar en paralelo con el back usando un servidor mock que respete `shared/protocol.md`.

## Fase 1: Base
- [x] **F1** Inicializar `client/` (Vite + React + TS + router + estilos + vitest + Testing Library), `VITE_SERVER_URL`. (FE-37)
- [x] **F2** Importar `shared/types.ts`; cliente Socket.IO tipado, `SocketProvider`, `store.ts` y `handlers.ts` base. (FE-29, FE-30) _Equivale a `state/session.ts` (conexión, login, eventos) en lugar de `SocketProvider.tsx` y `handlers.ts`._
- [x] **F3** `lib/contrast.ts` + `PlayerCard` + `ColorPicker`, con pruebas de contraste. (FE-2, FE-4)
- [x] **F4** `EntryPage`: nombre, color, vista previa, `guest:login`, token en `localStorage`, restauración de sesión. (FE-1, FE-3) (F2, F3)
- [x] **F5** `ConnectionBadge`, `Toasts` y `lib/errors.ts` (mapa de `ErrorCode`). (FE-29, FE-32)

## Fase 2: Lobby y salas
- [x] **F6** `LobbyPage` + `RoomList`: suscripción, estados vacío/carga, unirse. (FE-6, FE-7, FE-9) (F4)
- [x] **F7** `CreateRoomDialog` con validación (rondas 1/3/5/7, turno 5–30 s, por defecto 15). (FE-10, FE-11) (F6)
- [x] **F8** Unirse por código y por enlace `/sala/:code`; resolución de `COLOR_TAKEN` con selector. (FE-5, FE-8) (F6)
- [x] **F9** `RoomPage` base: carta propia, hueco de rival, código/enlace copiable, fase `waiting` y `countdown`. (FE-12) (F7)

## Fase 3: Juego
- [x] **F10** `useCountdown` + `RoundTimer` con corrección de reloj, énfasis en los últimos 5 s; pruebas con reloj falso. (FE-15) (F2)
- [x] **F11** `MoveButtons`: envío de `game:move`, bloqueo tras jugar, atajos de teclado, ARIA. (FE-13, FE-14) (F9)
- [x] **F12** `Scoreboard` y `RevealArena` con animación y mensajes de resultado (gana, pierde, empate, timeout, anulada). (FE-16) (F11)
- [x] **F13** `GameOverPanel`: ganador, marcador final, **Volver a jugar** y **Salir**, voto del rival, aviso si el rival sale. (FE-17..19, FE-21) (F12)
- [x] **F14** Salir durante partida con diálogo de confirmación. (FE-20) (F13)

## Fase 4: Chat y robustez
- [x] **F15** `ChatPanel`: mensajes con mini-carta, auto-scroll, límite y contador, rate limit, texto siempre escapado, historial al entrar. (FE-24..28) (F9)
- [x] **F16** `InactivityBanner` y manejo de `room:closed` (volver al lobby con motivo). (FE-22, FE-23) (F9)
- [~] **F17** Reconexión: reenvío de login, reemplazo por `room:state`, estado "reconectando", indicador de rival desconectado con su ventana de gracia. (FE-30, FE-31) (F2, F9) _Reconexión y estado "reconectando" hechos; el rival desconectado se muestra con texto, sin cuenta atrás de la ventana de gracia._

## Fase 5: Pulido y calidad
- [~] **F18** Responsive (móvil/escritorio), chat plegable en móvil, objetivos táctiles ≥ 44 px. (FE-34) _Diseño responsive y botones ≥ 44 px hechos; el chat no es plegable en móvil, queda debajo del juego._
- [~] **F19** Accesibilidad: foco por fase, `aria-live`, `prefers-reduced-motion`, revisión con teclado. (FE-35) _Atajos de teclado, `aria-live`, `prefers-reduced-motion` y foco al botón de revancha hechos; falta revisar el foco en cada fase y medir con Lighthouse._
- [x] **F20** Textos en `i18n/es.ts` y revisión de mensajes de error. (FE-32)
- [~] **F21** Pruebas de componentes y E2E con Playwright (dos navegadores: partida completa, revancha, chat, inactividad). (FE-38) _Hecho con Vitest/Testing Library y un E2E jsdom contra el servidor real; sin Playwright ni dos navegadores reales._
- [~] **F22** Build de producción y despliegue (hosting estático o servido por el backend), verificación de compatibilidad en navegadores. (FE-36, FE-37) _Build de producción verificado y servido por el backend; falta desplegar y probar en navegadores reales._

## Definición de hecho
- Flujo completo jugable entre dos navegadores contra el backend real.
- Ninguna pantalla muestra la jugada del rival antes de `game:roundResult`.
- "Volver a jugar" y "Salir" funcionan sin usar el chat.
- Lighthouse de accesibilidad ≥ 90 en lobby y sala.
