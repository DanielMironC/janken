# Backend: Requerimientos

Servidor Node.js + TypeScript + Express + Socket.IO. Contrato en [`../shared/protocol.md`](../shared/protocol.md).

## Sesión e identidad (RF-1, RF-2)
- **BE-1** Aceptar `guest:login` con `name` (2–16 chars, recortado, sin caracteres de control) y `color` (`#RRGGBB`). Rechazar con `NAME_INVALID` si no cumple.
- **BE-2** Emitir un `token` opaco (aleatorio, ≥128 bits) y asociarlo a un jugador. Con un token válido, restaurar la sesión; si expiró, `SESSION_EXPIRED`.
- **BE-3** Si el nombre ya existe en la sala, añadir sufijo `(2)`, `(3)`…
- **BE-4** Rechazar con `COLOR_TAKEN` si el color coincide con el de otro jugador de la sala (comparación exacta tras normalizar a minúsculas).

## Salas y lobby (RF-3, RF-4)
- **BE-5** `room:create`: validar `name` (3–24), `rounds ∈ {1,3,5,7}`, `turnSeconds` entero en [5, 30]. Generar un código único de 5–6 caracteres legibles (sin 0/O/1/I).
- **BE-6** `room:join`: validar existencia y cupo (máx. 2). `ROOM_NOT_FOUND` / `ROOM_FULL`.
- **BE-7** Mantener en memoria las salas y difundir `lobby:update` a los suscritos cuando cambie ocupación, alta o baja de una sala. Agrupar actualizaciones (debounce ~100 ms).
- **BE-8** La configuración de sala es inmutable tras crearla.
- **BE-9** Un jugador solo puede estar en una sala a la vez.

## Partida (RF-5, RF-6)
- **BE-10** Al entrar el 2.º jugador, pasar a `countdown` (3 s) y luego a `playing`.
- **BE-11** Guardar las jugadas ocultas. Aceptar una sola `game:move` por jugador por ronda (`ALREADY_MOVED`). Fuera de `playing`, `INVALID_PHASE`.
- **BE-12** Resolver al recibir las dos jugadas o al expirar el temporizador. Reglas: piedra > tijeras > papel > piedra.
- **BE-13** Empate: reason `tie`, la ronda se repite y no suma al marcador ni al contador de rondas.
- **BE-14** Timeout: quien no jugó pierde la ronda (`reason: 'timeout'`). Si ninguno jugó: ronda anulada (`voided`) y repetida; tras 2 anulaciones consecutivas, terminar la partida sin ganador y dejar la sala en `gameOver`.
- **BE-15** La partida termina cuando un jugador alcanza `ceil(rounds/2)` victorias (mejor de N). Para `rounds = 1`, la primera ronda no empatada decide.
- **BE-16** El temporizador es del servidor; el `deadline` se calcula como `Date.now() + turnSeconds*1000` al iniciar la ronda. Una jugada recibida después del `deadline` se ignora.

## Revancha y salida (RF-7)
- **BE-17** `game:rematch` solo en `gameOver`; registrar el voto. Con ambos votos, reiniciar marcador y volver a `countdown`.
- **BE-18** `room:leave` durante `playing`/`roundResult`: el rival gana (`reason: 'forfeit'`). En `gameOver`, el que queda vuelve a `waiting` y se limpian los votos.
- **BE-19** Un voto de revancha se invalida si el jugador sale.

## Inactividad (RF-8)
- **BE-20** Cada sala tiene un temporizador de 3 minutos que se **reinicia** con `game:move` válido o `chat:send` válido. Otros eventos (entrar, salir, revancha, lobby) no cuentan, salvo decisión explícita.
- **BE-21** A los 2 min 30 s emitir `room:closing { closesAt }`.
- **BE-22** Al vencer: emitir `room:closed { reason }`, sacar a los jugadores de la room de Socket.IO, borrar la sala y actualizar el lobby. Una sala sin jugadores conectados aplica el mismo plazo (`reason: 'empty'`).
- **BE-23** Al cerrar, cancelar todos los temporizadores de la sala (sin fugas).

## Chat (RF-9)
- **BE-24** `chat:send`: texto recortado, 1–200 chars, sin caracteres de control. Rechazar vacíos.
- **BE-25** Rate limit por jugador: 5 mensajes / 10 s → `RATE_LIMITED`.
- **BE-26** Guardar historial en memoria por sala (últimos 100) y enviarlo al unirse o reconectar.
- **BE-27** El texto se difunde tal cual (escape en el cliente), pero el servidor elimina caracteres de control y normaliza espacios.

## Conexión (RF-10)
- **BE-28** Al desconectarse un jugador, marcar `connected=false`, emitir `player:status` y abrir una ventana de gracia de 30 s.
- **BE-29** Si reconecta con su token en la ventana, restaurarlo y enviar `room:state`. Si no, tratarlo como abandono (BE-18).
- **BE-30** Un mismo token no puede tener dos sockets activos: el nuevo reemplaza al anterior.

## No funcionales
- **BE-31** Validar **todos** los payloads con `zod`; ante fallo, `INVALID_PAYLOAD` sin romper la conexión.
- **BE-32** CORS restringido a orígenes configurados (`CLIENT_ORIGIN`); configuración por variables de entorno.
- **BE-33** Endpoint `GET /health` para el despliegue.
- **BE-34** Logs estructurados de eventos clave (creación/cierre de salas, errores); sin registrar contenido del chat en nivel info.
- **BE-35** Capacidad objetivo: 100 salas / 200 conexiones en una instancia.
- **BE-36** Pruebas unitarias del motor de juego y del ciclo de vida de sala (con reloj falso), y pruebas de integración con dos clientes Socket.IO.
