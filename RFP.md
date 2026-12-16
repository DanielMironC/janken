# RFP: Piedra, Papel o Tijeras multijugador en tiempo real

Versión 1.0 · 2026-12-14

## 1. Resumen
Aplicación web para jugar Piedra, Papel o Tijeras entre 2 jugadores en salas, con chat integrado. Toda la interacción en vivo (movimientos, temporizador, chat y estado de sala) viaja por una conexión **WebSocket** persistente. El acceso es como invitado, sin correo ni contraseña.

## 2. Objetivos
- Entrar a jugar en menos de 10 segundos, sin registro.
- Partidas en vivo sin recargas ni polling.
- Servidor autoritativo: ningún cliente puede ver la jugada del rival antes de revelarse ni decidir el resultado.

## 3. Alcance

### Dentro del alcance
Acceso de invitado, personalización de color, lobby de salas, configuración de sala, partida por rondas con temporizador, chat en vivo, revancha/salida, cierre por inactividad.

### Fuera del alcance (v1)
Cuentas con correo, ranking e historial persistente, más de 2 jugadores por sala, espectadores, salas privadas con contraseña, app móvil nativa, moderación avanzada del chat.

## 4. Requerimientos funcionales

### RF-1 Acceso como invitado
- RF-1.1 El usuario ingresa un **nombre** (2 a 16 caracteres) y entra sin correo ni contraseña.
- RF-1.2 El servidor emite un identificador de sesión (token) guardado en el navegador para permitir reconexión durante la partida.
- RF-1.3 Los nombres no son únicos globalmente; dentro de una sala, si coinciden, el servidor añade un sufijo (p. ej. "Ana (2)").

### RF-2 Personalización: carta de jugador
- RF-2.1 El usuario elige un **color** de una paleta predefinida (o selector libre, a definir en diseño) antes de entrar al lobby.
- RF-2.2 Su nombre aparece en una **carta** con ese color, visible para él y su rival en la sala, en el marcador y junto a sus mensajes de chat.
- RF-2.3 Debe garantizarse contraste legible del texto sobre el color elegido (el texto cambia a claro u oscuro según luminancia).
- RF-2.4 No pueden coincidir ambos jugadores en el mismo color dentro de una sala; si coinciden, el segundo en entrar debe elegir otro.

### RF-3 Lobby y salas
- RF-3.1 El lobby lista las **salas abiertas** en tiempo real: nombre, creador, ocupación (1/2 o 2/2), número de rondas y duración del turno.
- RF-3.2 El usuario puede **unirse** a una sala con un cupo libre, o **crear** una nueva.
- RF-3.3 Una sala llena (2/2) no admite más jugadores.
- RF-3.4 Cada sala tiene un código corto compartible para unirse por enlace directo.

### RF-4 Configuración de sala (solo el creador, al crearla)
| Campo | Regla |
|---|---|
| Nombre de sala | 3 a 24 caracteres |
| Número de rondas | Seleccionable en un menú. Opciones sugeridas: 1, 3, 5, 7 (mejor de N) |
| Duración del turno | Seleccionable de 5 a **30 segundos** (máximo 30). Valor por defecto: **15 s** |

- RF-4.1 La configuración queda fija una vez creada la sala.
- RF-4.2 La configuración es visible para quien se une antes de entrar.

### RF-5 Flujo de partida
- RF-5.1 La partida inicia automáticamente al haber 2 jugadores en la sala (con una cuenta regresiva breve).
- RF-5.2 En cada ronda ambos eligen Piedra, Papel o Tijeras. Las jugadas se mantienen ocultas hasta que ambos jugaron o expira el tiempo.
- RF-5.3 Un jugador puede cambiar su elección mientras corra el tiempo y no la haya confirmado (comportamiento exacto a definir en diseño; por defecto, la elección es definitiva al confirmarla).
- RF-5.4 Al terminar la ronda se revelan ambas jugadas, se muestra el resultado (gana A, gana B, empate) y se actualiza el marcador.
- RF-5.5 Los empates no cuentan como ronda ganada; la ronda se repite hasta que haya ganador de ronda, respetando el número total configurado.
- RF-5.6 La partida termina cuando un jugador alcanza la mayoría de rondas (mejor de N).

### RF-6 Temporizador de ronda
- RF-6.1 Cada ronda tiene un temporizador igual a la duración configurada en la sala (por defecto 15 s, máximo 30 s).
- RF-6.2 El **servidor** es la fuente de verdad del tiempo; el cliente solo lo muestra, sincronizado con la marca de tiempo del servidor.
- RF-6.3 Si el tiempo llega a 0 y un jugador no eligió, **pierde la ronda**.
- RF-6.4 Si ninguno de los dos eligió, la ronda se **anula y se repite** (supuesto; confirmar). Tras 2 anulaciones consecutivas por falta de actividad, la partida termina y la sala sigue su regla de inactividad (RF-8).

### RF-7 Fin de partida: volver a jugar o salir
- RF-7.1 Al terminar, cada jugador ve dos acciones **independientes del chat**: **Volver a jugar** y **Salir de la sala**.
- RF-7.2 La revancha requiere que **ambos** pulsen "Volver a jugar"; se muestra el estado de espera del rival.
- RF-7.3 Si un jugador sale, el otro es notificado y puede esperar a otro jugador, o salir.
- RF-7.4 Salir también debe estar disponible durante la partida; abandonar una partida en curso otorga la victoria al rival.
- RF-7.5 Estas acciones funcionan con eventos propios, no dependen de comandos en el chat.

### RF-8 Cierre por inactividad
- RF-8.1 Una sala se cierra tras **3 minutos sin actividad**. Cuenta como actividad: un movimiento de juego o un mensaje de chat.
- RF-8.2 Dos minutos y medio después de la última actividad se avisa a los jugadores del cierre inminente (aviso opcional, recomendado).
- RF-8.3 Al cerrarse, el servidor notifica a los jugadores, cierra sus conexiones de la sala, los devuelve al lobby y elimina la sala de la lista.
- RF-8.4 Una sala vacía (sin jugadores conectados) se elimina tras el mismo periodo de inactividad.

### RF-9 Chat en vivo
- RF-9.1 Cada sala tiene un chat en tiempo real entre sus jugadores, por WebSocket.
- RF-9.2 Cada mensaje muestra la carta/color y el nombre del emisor y la hora.
- RF-9.3 Límites: máximo 200 caracteres por mensaje, rate limit (p. ej. 5 mensajes en 10 s) y escape de HTML para evitar XSS.
- RF-9.4 El historial del chat se conserva solo mientras la sala exista (memoria, sin persistencia).
- RF-9.5 El chat no bloquea ni interrumpe el juego; los botones de partida son independientes.

### RF-10 Conexión y reconexión
- RF-10.1 Todo el juego y el chat usan una conexión WebSocket persistente.
- RF-10.2 Ante una caída, el cliente intenta reconectar automáticamente y recuperar su lugar con su token durante una ventana de gracia (propuesta: 30 s).
- RF-10.3 Si el jugador no regresa en la ventana de gracia, pierde la partida en curso y se notifica al rival.
- RF-10.4 La interfaz muestra el estado de conexión (conectado, reconectando, desconectado).

## 5. Requerimientos no funcionales
- **Latencia:** propagación de eventos de juego y chat menor a 300 ms en condiciones normales.
- **Autoridad del servidor:** validación de todos los mensajes (esquema con `zod`), turnos, tiempos y resultados.
- **Seguridad:** sanitización de entradas, rate limiting por conexión, CORS restringido, sin secretos en el cliente.
- **Capacidad inicial:** al menos 100 salas simultáneas (200 conexiones) en una sola instancia.
- **Compatibilidad:** últimas dos versiones de Chrome, Firefox, Safari y Edge; diseño responsive (móvil y escritorio).
- **Accesibilidad:** operación por teclado, contraste suficiente, etiquetas ARIA en acciones del juego.
- **Idioma:** español en v1; textos externalizados para facilitar traducción.

## 6. Stack propuesto
| Capa | Tecnología |
|---|---|
| Servidor | Node.js + TypeScript + Express + Socket.IO (WebSocket con reconexión y rooms) |
| Cliente | Vite + React + TypeScript |
| Validación | zod (mensajes del socket) |
| Estado | En memoria (`Map` de salas); sin base de datos en v1 |
| Despliegue | Fly.io, Render o Railway (soportan WebSockets persistentes) |

## 7. Modelo de eventos (borrador)
**Cliente → Servidor:** `guest:login`, `lobby:subscribe`, `room:create`, `room:join`, `room:leave`, `game:move`, `game:rematch`, `chat:send`.

**Servidor → Cliente:** `lobby:update`, `room:state`, `game:roundStart` (con `deadline`), `game:roundResult`, `game:over`, `chat:message`, `room:closing`, `room:closed`, `error`.

## 8. Criterios de aceptación
1. Un usuario entra como invitado con solo un nombre y color, y ve su carta.
2. Crear una sala con rondas y duración de turno configurables (máx. 30 s) la hace aparecer en el lobby de otros usuarios sin recargar.
3. Dos jugadores completan una partida; ninguno ve la jugada del otro antes de la revelación.
4. Si un jugador no juega en el tiempo del turno, pierde la ronda.
5. Una sala sin movimientos ni mensajes durante 3 minutos se cierra y los jugadores vuelven al lobby.
6. Al terminar la partida, "Volver a jugar" y "Salir" funcionan sin usar el chat; la revancha requiere a ambos.
7. El chat llega en vivo a ambos y no afecta al flujo del juego.
8. Una desconexión breve (<30 s) no pierde la partida.

## 9. Fases propuestas
1. **Base:** proyecto, servidor Socket.IO, login de invitado, lobby y salas.
2. **Juego:** rondas, temporizador autoritativo, marcador y fin de partida.
3. **Chat y revancha:** chat, rate limiting, volver a jugar y salir.
4. **Robustez:** inactividad, reconexión, validaciones y pruebas.
5. **Pulido y despliegue:** UI de cartas y colores, animaciones, responsive, deploy.

## 10. Supuestos y puntos abiertos
- Si ambos jugadores no juegan en una ronda, esta se anula y se repite (RF-6.4); confirmar.
- Los empates se repiten y no cuentan como ronda (RF-5.5); confirmar.
- Ventana de reconexión de 30 s (RF-10.2) y opciones de rondas (1, 3, 5, 7): propuestas, ajustables.
- Selector de color: paleta fija vs. libre, a decidir en diseño.
