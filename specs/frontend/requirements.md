# Frontend: Requerimientos

SPA con Vite + React + TypeScript. Contrato en [`../shared/protocol.md`](../shared/protocol.md). Idioma: español, textos externalizados.

## Acceso e identidad (RF-1, RF-2)
- **FE-1** Pantalla de entrada con campo de nombre (2–16 chars, validación en vivo) y selector de color; botón "Entrar". Sin correo ni contraseña.
- **FE-2** Vista previa en vivo de la **carta** con el nombre y el color elegidos.
- **FE-3** Guardar el `token` en `localStorage` y reintentar `guest:login` con él al recargar; si falla, volver a la entrada.
- **FE-4** Texto de la carta con contraste legible: elegir claro/oscuro según la luminancia del color (WCAG ≥ 4.5:1).
- **FE-5** Ante `COLOR_TAKEN` al unirse, mostrar un selector para elegir otro color y reintentar.

## Lobby (RF-3)
- **FE-6** Lista de salas en tiempo real (nombre, creador, ocupación, rondas, turno), actualizada con `lobby:update` sin recargar.
- **FE-7** Botón "Unirse" (deshabilitado si la sala está llena) y botón "Crear sala".
- **FE-8** Unirse por código y por enlace directo (`/sala/:code`).
- **FE-9** Estado vacío ("No hay salas, crea la primera") y de carga.

## Crear sala (RF-4)
- **FE-10** Formulario: nombre (3–24), rondas (1, 3, 5, 7) y duración del turno (slider o selector 5–30 s, por defecto 15). Validación del lado del cliente alineada con el servidor.
- **FE-11** Mostrar la configuración de una sala antes de unirse y dentro de ella.

## Sala y partida (RF-5, RF-6)
- **FE-12** Vista de sala con: carta de cada jugador, marcador, ronda actual, estado ("Esperando rival…", cuenta regresiva, etc.) y chat.
- **FE-13** Tres botones de jugada (Piedra, Papel, Tijeras) con teclado (`1`, `2`, `3` o `R`, `P`, `S`) y accesibles (ARIA).
- **FE-14** Al jugar, bloquear los botones y mostrar "Jugada enviada"; el rival ve "ya jugó" sin conocer la jugada.
- **FE-15** **Temporizador visual** (barra circular o lineal) calculado desde `deadline` corrigiendo el desfase con el reloj del servidor; énfasis visual en los últimos 5 s.
- **FE-16** Animación de revelación al recibir `game:roundResult` y mensaje claro del resultado (gana, pierde, empate, timeout, ronda anulada).
- **FE-17** Pantalla de fin de partida con ganador y marcador final.

## Revancha y salida (RF-7)
- **FE-18** Al terminar: botones **Volver a jugar** y **Salir de la sala**, separados del chat y con estilos distintos.
- **FE-19** Tras pulsar "Volver a jugar", mostrar "Esperando al rival…" y reflejar su voto.
- **FE-20** "Salir" está disponible también durante la partida, con confirmación si hay una partida en curso (implica derrota).
- **FE-21** Si el rival sale, mostrar un aviso claro y las opciones: esperar a otro jugador o salir.

## Inactividad (RF-8)
- **FE-22** Con `room:closing` mostrar un aviso con cuenta regresiva ("La sala se cerrará en 30 s por inactividad") que desaparece al haber actividad (nuevo `room:state` con `closesAt` posterior).
- **FE-23** Con `room:closed`, mostrar el motivo y volver al lobby.

## Chat (RF-9)
- **FE-24** Panel de chat con mensajes mostrando mini-carta/color, nombre y hora; auto-scroll al final salvo que el usuario haya subido.
- **FE-25** Input con límite de 200 caracteres y contador; envío con Enter; deshabilitado y con aviso si hay `RATE_LIMITED`.
- **FE-26** Renderizar el texto siempre como texto (nunca como HTML).
- **FE-27** Mostrar el historial recibido al entrar o reconectar.
- **FE-28** El chat no bloquea las acciones del juego; fallos del chat no afectan la partida.

## Conexión (RF-10)
- **FE-29** Indicador de estado de conexión (conectado, reconectando, desconectado) visible en todas las pantallas.
- **FE-30** Reconexión automática; tras reconectar, reemplazar el estado local por el `room:state` recibido.
- **FE-31** Si el rival está desconectado (`player:status`), mostrarlo en su carta con la cuenta de la ventana de gracia.

## Errores y UX
- **FE-32** Mapear cada `ErrorCode` a un mensaje en español comprensible (toasts).
- **FE-33** Estados de carga y vacíos en cada pantalla.

## No funcionales
- **FE-34** Responsive (móvil ≥ 360 px y escritorio); objetivos táctiles ≥ 44 px.
- **FE-35** Accesibilidad: navegación por teclado, foco visible, `aria-live` para resultados y cuenta regresiva (sin leer cada segundo), respeto de `prefers-reduced-motion`.
- **FE-36** Compatibilidad con las últimas 2 versiones de Chrome, Firefox, Safari y Edge.
- **FE-37** Ningún secreto ni URL sensible en el bundle; el URL del servidor viene de `VITE_SERVER_URL`.
- **FE-38** Pruebas de componentes y lógica (hook del temporizador, reducer de estado) y un flujo E2E con dos navegadores.
