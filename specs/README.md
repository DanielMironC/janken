# Specs: Piedra, Papel o Tijeras multijugador

Derivadas de [`../RFP.md`](../RFP.md). Cada spec referencia los requerimientos del RFP (RF-x).

## Estructura
```
specs/
├── README.md              ← este índice
├── shared/
│   └── protocol.md        ← contrato de eventos WebSocket y tipos (fuente de verdad front/back)
├── backend/
│   ├── requirements.md    ← qué debe cumplir el servidor
│   ├── design.md          ← arquitectura, módulos, máquinas de estado
│   └── tasks.md           ← backlog ordenado
└── frontend/
    ├── requirements.md    ← qué debe cumplir el cliente
    ├── design.md          ← pantallas, componentes, estado
    └── tasks.md           ← backlog ordenado
```

## Reparto de responsabilidades
| Tema | Backend | Frontend |
|---|---|---|
| Sesión de invitado | Emite token, valida nombre | Formulario, guarda token en `localStorage` |
| Color / carta | Valida color y unicidad en sala | Selector, renderiza la carta, contraste |
| Salas y lobby | Fuente de verdad, difunde `lobby:update` | Lista, crear, unirse |
| Configuración de sala | Valida rondas y turno (máx. 30 s) | Formulario de creación |
| Rondas y resultado | Autoritativo: guarda jugadas, calcula ganador | Envía jugada, muestra revelación |
| Temporizador | Calcula `deadline`, dispara timeout | Cuenta regresiva visual sincronizada |
| Inactividad (3 min) | Timer por sala, cierre y limpieza | Aviso de cierre, vuelta al lobby |
| Revancha / salir | Máquina de estados de partida | Botones independientes del chat |
| Chat | Valida, limita, difunde | UI, escape al renderizar |
| Reconexión | Ventana de gracia de 30 s | Reintento automático, indicador de estado |

## Orden de lectura
1. `shared/protocol.md`
2. `backend/*` y `frontend/*` (se pueden implementar en paralelo una vez fijado el protocolo)

## Supuestos heredados del RFP (sección 10)
Ronda sin jugadas de ninguno se anula; empates se repiten; reconexión 30 s; rondas 1/3/5/7; abandono da victoria al rival.
