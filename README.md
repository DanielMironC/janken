# Piedra, Papel o Tijeras multijugador

Juego web en tiempo real para 2 jugadores, con salas, chat y acceso como invitado (sin correo ni contraseña). Toda la interacción en vivo (jugadas, temporizador, chat y estado de sala) viaja por WebSocket.

- Requerimientos: [`RFP.md`](RFP.md)
- Especificaciones: [`specs/README.md`](specs/README.md) (backend, frontend y protocolo)

## Contenido
1. [Requisitos](#requisitos)
2. [Dependencias](#dependencias)
3. [Instalación y ejecución](#instalación-y-ejecución)
4. [Cómo probarlo a mano](#cómo-probarlo-a-mano)
5. [Pruebas automáticas](#pruebas-automáticas)
6. [Producción](#producción)
7. [Configuración](#configuración)
8. [Estructura](#estructura)
9. [Reglas del juego implementadas](#reglas-del-juego-implementadas)
10. [Estado y pendientes](#estado-y-pendientes)

## Requisitos
| Herramienta | Versión | Nota |
|---|---|---|
| Node.js | 20 o superior | Desarrollado y probado con 24.12 |
| npm | 10 o superior | Probado con 11.6 (usa *workspaces*) |
| Navegador | Chrome, Firefox, Safari o Edge recientes | Para jugar |
| Docker | Opcional | Solo para la imagen del `Dockerfile` (aún sin probar) |

No necesita base de datos ni servicios externos: el estado vive en la memoria del servidor.

## Dependencias
Se instalan todas con un solo `npm install` en la raíz (monorepo con workspaces `server` y `client`). Las versiones indicadas son las que quedaron instaladas y fijadas en `package-lock.json`.

### Servidor (`server/`)
**Producción**
| Paquete | Versión | Para qué |
|---|---|---|
| `express` | 4.22 | Servidor HTTP: `/health` y archivos estáticos del cliente |
| `socket.io` | 4.8 | WebSocket con salas, reconexión y confirmaciones (acks) |
| `zod` | 3.25 | Validación de todos los mensajes entrantes |
| `cors` | 2.8 | Restringe los orígenes permitidos |
| `tsx` | 4.23 | Ejecuta TypeScript directamente, sin paso de compilación |

**Desarrollo**
| Paquete | Versión | Para qué |
|---|---|---|
| `typescript` | 5.9 | Comprobación de tipos |
| `vitest` | 2.1 | Pruebas unitarias e integración |
| `socket.io-client` | 4.8 | Clientes de prueba en la integración |
| `@types/node`, `@types/express`, `@types/cors` | 22.20, 4.17, 2.8 | Tipos |

### Cliente (`client/`)
**Producción**
| Paquete | Versión | Para qué |
|---|---|---|
| `react`, `react-dom` | 18.3 | Interfaz |
| `react-router-dom` | 6.30 | Rutas: entrada, lobby y sala (`/sala/:code`) |
| `socket.io-client` | 4.8 | Conexión WebSocket con el servidor |
| `zustand` | 5.1 | Estado global |

**Desarrollo**
| Paquete | Versión | Para qué |
|---|---|---|
| `vite` | 5.4 | Servidor de desarrollo y build |
| `@vitejs/plugin-react` | 4.7 | Soporte de React en Vite |
| `typescript` | 5.9 | Comprobación de tipos |
| `vitest` | 2.1 | Pruebas |
| `jsdom` | 25.0 | Navegador simulado para las pruebas |
| `@testing-library/react` | 16.3 | Pruebas de componentes |
| `@testing-library/jest-dom` | 6.9 | Aserciones sobre el DOM |
| `@types/react`, `@types/react-dom` | 18.3 | Tipos |

> Las pruebas de punta a punta del cliente (`client/test/e2e.test.tsx`) arrancan el servidor real importando `server/src`, por lo que dependen de los paquetes del servidor. El workspace los resuelve solo; solo hace falta no instalar el cliente de forma aislada.

### Compartido (`shared/`)
`shared/types.ts` no tiene dependencias: contiene los tipos y constantes del protocolo que importan ambos lados.

## Instalación y ejecución
```bash
cd janken
npm install

# En dos terminales:
npm run dev:server     # http://localhost:3001   (GET /health)
npm run dev:client     # http://localhost:5173
```
Abre **http://localhost:5173**. El servidor se reinicia solo al cambiar el código.

## Cómo probarlo a mano
Abre el juego en **dos ventanas distintas** (una normal y otra de incógnito). Si usas dos pestañas normales comparten el `localStorage` y la segunda tomaría la sesión de la primera.

1. **Ventana A:** escribe un nombre, elige color y pulsa *Entrar*. Pulsa *Crear sala* (para probar rápido: 1 ronda y 5 s por turno).
2. **Ventana B:** entra con otro nombre y color. La sala aparece sola en el lobby; pulsa *Unirse*.
3. Tras la cuenta atrás de 3 s empieza la partida.

| Qué comprobar | Cómo |
|---|---|
| Temporizador | No juegues hasta que llegue a 0: pierdes la ronda. |
| Atajos | Teclas `1`, `2`, `3` o `R`, `P`, `S`. |
| Jugada oculta | El rival solo ve "Tu rival ya jugó", nunca qué jugó. |
| Empate | Juega lo mismo en ambas ventanas: la ronda se repite. |
| Nadie juega | La ronda se anula; dos anuladas seguidas terminan la partida. |
| Chat | Llega al instante. Seis mensajes seguidos activan el límite. |
| Fin de partida | *Volver a jugar* (requiere a ambos) y *Salir de la sala*, independientes del chat. |
| Abandono | *Salir* a media partida da la victoria al rival. |
| Color repetido | Entrar con el mismo color pide elegir otro. |
| Enlace directo | *Copiar enlace* y pegarlo en otra ventana. |
| Reconexión | F5 en plena partida: vuelves a tu sala (ventana de 30 s). |
| Inactividad | Sala quieta: aviso a los 2:30 y cierre a los 3:00. Jugar o chatear reinicia el plazo. |

Para ver la inactividad sin esperar, arranca el servidor con tiempos acelerados:
```bash
TIMING_SCALE=0.1 npm run dev:server
```

## Pruebas automáticas
```bash
npm test             # servidor (34) + cliente (22)
npm run typecheck    # ambos workspaces
npm test -w server   # solo servidor
npm test -w client   # solo cliente
```
- **Servidor:** reglas del juego; ciclo de vida de la sala con reloj falso (timeouts, anuladas, inactividad, gracia de reconexión, limpieza de temporizadores); integración con sockets reales.
- **Cliente:** contraste de la carta, cuenta atrás, estado, componentes (chat, jugadas, diálogo de sala, fin de partida) y un flujo completo con la interfaz React real contra el servidor real.

## Producción
Un solo proceso sirve el cliente y los WebSockets desde el mismo origen:
```bash
npm run build
STATIC_DIR=$PWD/client/dist PORT=3001 CLIENT_ORIGIN=https://tu-dominio \
  npx tsx server/src/index.ts
```
Debe desplegarse en un host que permita WebSockets de larga duración (Fly.io, Render, Railway o una VM). Las plataformas *serverless* (Vercel, Netlify) no sirven para el servidor.

Como el estado está en memoria, **usa una sola instancia**: con varias, dos jugadores podrían caer en procesos distintos y no verse. Reiniciar el servidor cierra todas las salas.

Imagen Docker (escrita, **sin probar**):
```bash
docker build -t janken .
docker run -p 3001:3001 -e CLIENT_ORIGIN=https://tu-dominio janken
```

## Configuración
**Servidor** (ver `server/.env.example`)
| Variable | Por defecto | Uso |
|---|---|---|
| `PORT` | `3001` | Puerto |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Orígenes CORS, separados por coma |
| `STATIC_DIR` | — | Si existe, sirve el build del cliente |
| `TIMING_SCALE` | `1` | Solo pruebas: acelera todos los tiempos (`0.1` = 10 veces más rápido) |
| `LOG_LEVEL` | — | `silent` desactiva los logs |

**Cliente** (ver `client/.env.example`)
| Variable | Por defecto | Uso |
|---|---|---|
| `VITE_SERVER_URL` | `http://localhost:3001` en desarrollo; mismo origen en producción | URL del servidor WebSocket |

## Estructura
```
janken/
├── shared/types.ts          tipos y constantes del protocolo (fuente de verdad)
├── server/src/
│   ├── app.ts               Express + Socket.IO y conexión sala ↔ sockets
│   ├── index.ts             arranque
│   ├── config.ts            variables de entorno y tiempos
│   ├── domain/              game.ts (reglas puras) y room.ts (máquina de estados)
│   ├── services/            sessionStore, roomManager, rateLimiter
│   ├── socket/              handlers por área: sesión, lobby, sala, juego, chat
│   └── lib/                 schemas (zod), errores, códigos de sala, logs
├── client/src/
│   ├── routes/              EntryPage, LobbyPage, RoomPage
│   ├── components/          carta, colores, jugadas, temporizador, chat, etc.
│   ├── state/               socket, api con acks, store (zustand), session
│   ├── hooks/               useCountdown, useHotkeys
│   └── lib/                 contraste, errores, textos en español, paleta
├── specs/                   RFP desglosado en specs de backend, frontend y protocolo
├── Dockerfile
└── RFP.md
```

## Reglas del juego implementadas
- **Invitado:** nombre de 2 a 16 caracteres y un color. El nombre se muestra en una carta de ese color con texto de contraste legible. Dos jugadores de una sala no pueden compartir color.
- **Salas:** lista en vivo, crear con nombre, rondas (1, 3, 5 o 7: mejor de N) y turno de 5 a 30 s (15 por defecto). Se entra desde la lista, por código o por enlace. Máximo 2 jugadores.
- **Rondas:** el servidor guarda las jugadas ocultas y calcula el resultado. Quien no juega a tiempo pierde la ronda. Si nadie juega, la ronda se anula y se repite (dos anuladas seguidas terminan la partida sin ganador). Los empates se repiten.
- **Chat:** en vivo, hasta 200 caracteres, 5 mensajes cada 10 s. Se conserva el historial mientras la sala exista.
- **Fin de partida:** *Volver a jugar* (requiere a ambos) y *Salir* son botones propios, independientes del chat.
- **Inactividad:** la sala se cierra tras 3 minutos sin movimientos ni chat, con aviso a los 2:30.
- **Conexión:** reconexión automática; si un jugador no vuelve en 30 s, pierde la partida.

## Estado y pendientes
Funciona de punta a punta en las pruebas automáticas. Sin hacer todavía:
- Prueba de carga (objetivo: 100 salas / 200 conexiones).
- Verificar la imagen Docker y desplegar.
- Revisar la interfaz en navegadores reales y medir accesibilidad con Lighthouse.
- Chat plegable en móvil y cuenta atrás de la ventana de gracia del rival desconectado.

El detalle por tarea está en `specs/backend/tasks.md` y `specs/frontend/tasks.md` (`[x]` hecho, `[~]` parcial).
