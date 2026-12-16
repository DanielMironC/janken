# Design System Master File

> **LOGIC:** When building a specific page, first check `design-system/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below.

---

**Project:** Janken Arcade
**Generated:** 2026-12-16 09:48:24
**Category:** Arcade & Retro Game

---

## Global Rules

### Color Palette

> **Nota:** esta paleta reemplaza a la original generada por la skill (rojo/azul/verde). Se calibró a mano a partir de una imagen de referencia de un salón arcade de cabinets neón (magenta/cian/naranja sobre negro violáceo), no es un match directo de la base de datos de `ui-ux-pro-max`.

| Role | Hex | CSS Variable |
|------|-----|--------------|
| Primary (Piedra) | `#FF2E7E` | `--color-primary` |
| Primary Dark | `#8C0D47` | `--color-primary-dark` |
| On Primary | `#1A0F28` | `--color-on-primary` |
| Secondary (Papel) | `#27E2D4` | `--color-secondary` |
| Secondary Dark | `#0E8E86` | `--color-secondary-dark` |
| On Secondary | `#0B1F1D` | `--color-on-secondary` |
| Accent/CTA (Tijera) | `#FF9A1F` | `--color-accent` |
| Accent Dark | `#CC6E00` | `--color-accent-dark` |
| On Accent/CTA | `#1A0F00` | `--color-on-accent` |
| Win/Success | `#3DFF6E` | `--color-success` |
| Background | `#0B0618` | `--color-background` |
| Foreground | `#F5F0FF` | `--color-foreground` |
| Card | `#15101F` | `--color-card` |
| Card Foreground | `#F5F0FF` | `--color-card-foreground` |
| Muted | `#1E1730` | `--color-muted` |
| Muted Foreground | `#A89CC8` | `--color-muted-foreground` |
| Border | `rgba(255,255,255,0.08)` | `--color-border` |
| Destructive | `#FF3B3B` | `--color-destructive` |
| On Destructive | `#FFFFFF` | `--color-on-destructive` |
| Ring | `#FF2E7E` | `--color-ring` |

**Color Notes:** Magenta (piedra) + cian (papel) + naranja (tijera) sobre negro violáceo profundo — look "salón arcade" con cabinets de colores saturados, en vez del rojo/azul/verde genérico anterior.

### Typography

> **Actualizado:** reemplaza el heading original (Press Start 2P) por `Black Ops One`, pedido explícitamente por el usuario. No es un pairing verificado en la base de `ui-ux-pro-max` (no hay match para esa fuente en `typography.csv`) — queda como decisión manual. `VT323` se mantiene para body/texto largo porque Black Ops One es display de un solo peso (400) y se vuelve ilegible en bloques de texto chico.

- **Heading Font:** Black Ops One (display, stencil/militar, un solo peso 400)
- **Body Font:** VT323 (sin cambios)
- **Mood:** stencil, militar, arcade, impacto, bold
- **Google Fonts:** [Black Ops One + VT323](https://fonts.googleapis.com/css2?family=Black+Ops+One&family=VT323&display=swap)

**CSS Import:**
```css
@import url('https://fonts.googleapis.com/css2?family=Black+Ops+One&family=VT323&display=swap');
```

**Tailwind Config:**
```js
fontFamily: {
  display: ['Black Ops One', 'cursive'],
  body: ['VT323', 'monospace'],
}
```

### Spacing Variables

| Token | Value | Usage |
|-------|-------|-------|
| `--space-xs` | `4px` / `0.25rem` | Tight gaps |
| `--space-sm` | `8px` / `0.5rem` | Icon gaps, inline spacing |
| `--space-md` | `16px` / `1rem` | Standard padding |
| `--space-lg` | `24px` / `1.5rem` | Section padding |
| `--space-xl` | `32px` / `2rem` | Large gaps |
| `--space-2xl` | `48px` / `3rem` | Section margins |
| `--space-3xl` | `64px` / `4rem` | Hero padding |

### Shadow Depths

| Level | Value | Usage |
|-------|-------|-------|
| `--shadow-sm` | `0 1px 2px rgba(0,0,0,0.05)` | Subtle lift |
| `--shadow-md` | `0 4px 6px rgba(0,0,0,0.1)` | Cards, buttons |
| `--shadow-lg` | `0 10px 15px rgba(0,0,0,0.1)` | Modals, dropdowns |
| `--shadow-xl` | `0 20px 25px rgba(0,0,0,0.15)` | Hero images, featured cards |

---

## Component Specs

### Buttons

Botones estilo "cabinet arcade": gradiente posterizado (bandas duras, no degradé suave) para que se lea pixelado, con borde grueso oscuro y un "step" inferior que simula el botón físico presionado.

> **Ajuste de contraste:** la v1 usaba texto oscuro (`#1A0F28` / `#0B1F1D` / `#1A0F00`) sobre el color del botón. Pasaba el checker de contraste AA en el banda principal, pero visualmente se sentía "apagado" al mezclarse con las bandas intermedias del degradé. Se reemplazó por **texto blanco con contorno duro negro** (técnica de 4 `text-shadow` apilados, sin blur — look "HUD de arcade"/cómic), que se lee igual de bien sobre cualquiera de las 3 bandas de color. También se sacaron los emojis de los labels (☝️ pedido explícito): el ícono es opcional y, si se usa, debe ser un SVG (Phosphor/Lucide), nunca emoji.

> **v3 — redondos + borde oscurecido por color + hover animado:** a pedido del usuario, se pasó de esquinas casi rectas a `border-radius: 999px` (botón físico de cabinet, circular/píldora). El borde ya no es negro/casi-negro: es una versión oscura **del mismo matiz** de cada botón (`#8C0D47` magenta oscuro / `#0E6560` cian oscuro / `#8C4A00` naranja oscuro), para que se sienta parte del mismo botón en vez de un contorno genérico. En hover, el botón se levanta (`translateY(-4px)`), crece levemente (`scale(1.06)`) y tira un **glow de neón** del color propio — con `cubic-bezier(.34,1.56,.64,1)` (un poco de "overshoot" elástico, sensación arcade) en vez de un ease lineal. Respeta `prefers-reduced-motion`.

```css
/* Texto de botón: blanco + contorno duro negro, válido para las 3 variantes */
.btn-label {
  color: #FFFFFF;
  text-shadow:
    2px 2px 0 #000,
    -2px -2px 0 #000,
    2px -2px 0 #000,
    -2px 2px 0 #000;
}

.btn {
  border-radius: 999px;
  border-width: 4px;
  border-style: solid;
  padding: 12px 24px;
  font-weight: 700;
  cursor: pointer;
  transition: transform 180ms cubic-bezier(.34,1.56,.64,1),
              box-shadow 180ms cubic-bezier(.34,1.56,.64,1),
              filter 150ms ease;
}
.btn:hover { filter: brightness(1.15); transform: translateY(-4px) scale(1.06); }
.btn:active { transform: translateY(2px) scale(0.98); box-shadow: none !important; }

@media (prefers-reduced-motion: reduce) {
  .btn, .btn:hover, .btn:active { transform: none; transition: filter 150ms ease; }
}

/* Primary Button — Piedra (magenta) */
.btn-primary {
  background: linear-gradient(180deg,
    #FFAEDA 0%, #FFAEDA 18%,
    #FF2E7E 18%, #FF2E7E 55%,
    #C91463 55%, #C91463 82%,
    #8C0D47 82%, #8C0D47 100%);
  border-color: #8C0D47;
  box-shadow: 0 5px 0 #5C0A30, inset 2px 2px 0 rgba(255,255,255,0.25);
}
.btn-primary:hover {
  box-shadow: 0 9px 0 #5C0A30, 0 0 18px 2px rgba(255,46,126,0.65), inset 2px 2px 0 rgba(255,255,255,0.25);
}

/* Secondary Button — Papel (cian) */
.btn-secondary {
  background: linear-gradient(180deg,
    #9FF4EE 0%, #9FF4EE 18%,
    #27E2D4 18%, #27E2D4 55%,
    #0E8E86 55%, #0E8E86 82%,
    #0B5652 82%, #0B5652 100%);
  border-color: #0E6560;
  box-shadow: 0 5px 0 #063734, inset 2px 2px 0 rgba(255,255,255,0.25);
}
.btn-secondary:hover {
  box-shadow: 0 9px 0 #063734, 0 0 18px 2px rgba(39,226,212,0.65), inset 2px 2px 0 rgba(255,255,255,0.25);
}

/* Accent Button — Tijera (naranja) */
.btn-accent {
  background: linear-gradient(180deg,
    #FFD199 0%, #FFD199 18%,
    #FF9A1F 18%, #FF9A1F 55%,
    #CC6E00 55%, #CC6E00 82%,
    #8C4A00 82%, #8C4A00 100%);
  border-color: #8C4A00;
  box-shadow: 0 5px 0 #5C3100, inset 2px 2px 0 rgba(255,255,255,0.25);
}
.btn-accent:hover {
  box-shadow: 0 9px 0 #5C3100, 0 0 18px 2px rgba(255,154,31,0.65), inset 2px 2px 0 rgba(255,255,255,0.25);
}
```

> Las 3 variantes comparten el mismo "recorte" de bandas (18% / 55% / 82%) para el bevel y la misma curva de hover — solo cambia el matiz. `:active` baja el botón 2px y aplana la sombra, imitando el click físico de un botón de arcade. El texto (`.btn-label`, aplicado dentro de cada botón) siempre es blanco con contorno negro, sin importar la variante de color.

### Player Card

Card para representar a cada jugador en sala de espera / partida (vos vs. rival), con avatar, estado de conexión/turno y rondas ganadas como "pips" tipo vidas de arcade (en vez de un contador numérico).

Implementación real en [`client/src/components/PlayerBadge.tsx`](../../client/src/components/PlayerBadge.tsx) + `client/src/styles/app.css`. **Diferencia clave respecto a la primera propuesta**: cada jugador elige su propio color libremente (`ColorPicker`, no solo magenta/cian), así que el avatar no usa 2 variantes fijas `--you`/`--rival`: las 4 bandas del gradiente posterizado (`--pc-c1..c4`) se calculan en runtime a partir de ese color con `pixelShades()` en [`client/src/lib/contrast.ts`](../../client/src/lib/contrast.ts) (misma receta de aclarar/oscurecer que usan los botones, aplicada a cualquier hex).

```css
.player-card {
  background: var(--color-card);
  border-radius: 16px;
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  border: 3px solid var(--pc-c4);
  box-shadow: 0 6px 0 var(--pc-c4), 0 0 20px -6px var(--pc-glow);
}
.player-card--offline { opacity: .6; filter: grayscale(.35); } /* jugador desconectado */

.player-avatar {
  width: 56px;
  height: 56px;
  border-radius: 999px; /* redondo, como los botones de jugada */
  border: 3px solid var(--pc-c4);
  background: linear-gradient(180deg,
    var(--pc-c1) 0%, var(--pc-c1) 18%,
    var(--pc-c2) 18%, var(--pc-c2) 55%,
    var(--pc-c3) 55%, var(--pc-c3) 82%,
    var(--pc-c4) 82%, var(--pc-c4) 100%); /* mismo recorte 18/55/82 que .btn y .move */
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'Black Ops One', cursive;
  color: #FFFFFF;
  text-shadow: 1.5px 1.5px 0 #000, -1.5px -1.5px 0 #000, 1.5px -1.5px 0 #000, -1.5px 1.5px 0 #000;
}

.status-dot { width: 10px; height: 10px; border-radius: 999px; }
.status-dot--online   { background: var(--color-success); box-shadow: 0 0 6px 1px var(--color-success); }
.status-dot--offline  { background: var(--color-destructive); box-shadow: 0 0 6px 1px var(--color-destructive); }
.status-dot--pending  { background: var(--color-accent); box-shadow: 0 0 6px 1px var(--color-accent); animation: pulse-dot 1s steps(2) infinite; }

.blink-cursor { animation: blink 1s steps(2) infinite; } /* para "ELIGIENDO_" */

@keyframes pulse-dot { 50% { opacity: 0.25; } }
@keyframes blink { 50% { opacity: 0; } }

/* Rondas: un "pip" cuadrado por cada ronda necesaria para ganar la partida (no por ronda jugada) */
.pip { width: 16px; height: 16px; border-radius: 3px; border: 2px solid var(--color-border); background: transparent; }
.pip--won { background: var(--color-success); border-color: var(--color-success); }

@media (prefers-reduced-motion: reduce) {
  .status-dot--pending, .blink-cursor { animation: none; }
}
```

**Importante — nunca elegir el color de texto por luminancia para el avatar/iniciales**: igual que en los botones, las iniciales cruzan varias bandas del gradiente (clara y oscura a la vez), así que un solo color de texto calculado por contraste siempre falla en alguna banda. La solución es la misma que en `.btn`: texto **siempre blanco** + contorno negro duro de 4 direcciones, nunca condicional.

**Contenido del card:** avatar (iniciales, color propio del jugador) → nombre (Black Ops One) → estado con punto de color + label VT323 ("Ya jugaste" / "Tu rival ya jugó" / "Eligiendo_" con cursor parpadeante / "Desconectado") → fila de pips (tantos como rondas hacen falta para ganar el match; se llenan en verde según las rondas que ese jugador ya ganó). No hay pip "perdida": el servidor solo guarda el marcador acumulado (`room.score`), no el resultado de cada ronda pasada.

### Íconos de jugada (SVG, sin emoji)

Reemplazan a 🪨📄✂️. Fuente real: [`client/src/components/icons/MoveIcons.tsx`](../../client/src/components/icons/MoveIcons.tsx). Mismo lenguaje visual que el texto de los botones: relleno blanco + contorno duro negro (3px), nada de `currentColor`/gradiente en el ícono — así queda legible sobre cualquiera de las 3 bandas de color del botón que lo contiene.

```html
<!-- Rock -->
<svg viewBox="0 0 48 48"><path d="M24 4 L40 13 V31 L24 44 L8 31 V13 Z" fill="#FFFFFF" stroke="#000" stroke-width="3" stroke-linejoin="round"/></svg>

<!-- Paper -->
<svg viewBox="0 0 48 48">
  <path d="M9 4 H29 L39 14 V44 H9 Z" fill="#FFFFFF" stroke="#000" stroke-width="3" stroke-linejoin="round"/>
  <path d="M29 4 L29 14 L39 14 Z" fill="#00000026" stroke="#000" stroke-width="2" stroke-linejoin="round"/>
</svg>

<!-- Scissors -->
<svg viewBox="0 0 48 48">
  <path d="M15 32 L41 6 M33 32 L7 6" fill="none" stroke="#000" stroke-width="7" stroke-linecap="round"/>
  <path d="M15 32 L41 6 M33 32 L7 6" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round"/>
  <circle cx="12" cy="36" r="7" fill="#FFFFFF" stroke="#000" stroke-width="3"/>
  <circle cx="36" cy="36" r="7" fill="#FFFFFF" stroke="#000" stroke-width="3"/>
</svg>
```

### Move Cards (Piedra / Papel / Tijera — botones reales del juego)

No son el mismo componente que `.btn`: son más grandes, tienen esquinas muy redondeadas (no píldora completa) para alojar ícono + label + atajo de teclado, y cada una lleva el color de su jugada. CSS real en `client/src/styles/app.css`:

```css
.move {
  --mv-c1: #fff; --mv-c2: #ccc; --mv-c3: #999; --mv-c4: #666; /* sobreescrito por variante */
  color: #FFFFFF;
  text-shadow: 2px 2px 0 #000, -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000;
  background: linear-gradient(180deg,
    var(--mv-c1) 0%, var(--mv-c1) 18%,
    var(--mv-c2) 18%, var(--mv-c2) 55%,
    var(--mv-c3) 55%, var(--mv-c3) 82%,
    var(--mv-c4) 82%, var(--mv-c4) 100%);
  border: 4px solid var(--mv-c4);
  border-radius: 28px; /* "squircle", no píldora — diferencia visual con .btn */
  width: 124px; min-height: 134px;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .4rem;
  font-family: 'Black Ops One', cursive; font-size: .78rem; cursor: pointer; position: relative; padding: .6rem;
  box-shadow: 0 5px 0 var(--mv-c4);
  transition: transform 180ms cubic-bezier(.34,1.56,.64,1), box-shadow 180ms cubic-bezier(.34,1.56,.64,1), filter 150ms ease;
}
.move-rock      { --mv-c1: #FFAEDA; --mv-c2: #FF2E7E; --mv-c3: #C91463; --mv-c4: #8C0D47; }
.move-paper     { --mv-c1: #9FF4EE; --mv-c2: #27E2D4; --mv-c3: #0E8E86; --mv-c4: #0E6560; }
.move-scissors  { --mv-c1: #FFD199; --mv-c2: #FF9A1F; --mv-c3: #CC6E00; --mv-c4: #8C4A00; }

.move:hover:not(:disabled) { transform: translateY(-5px) scale(1.05); filter: brightness(1.12); }
.move-rock:hover:not(:disabled)     { box-shadow: 0 9px 0 var(--mv-c4), 0 0 20px 2px rgba(255,46,126,0.6); }
.move-paper:hover:not(:disabled)    { box-shadow: 0 9px 0 var(--mv-c4), 0 0 20px 2px rgba(39,226,212,0.6); }
.move-scissors:hover:not(:disabled) { box-shadow: 0 9px 0 var(--mv-c4), 0 0 20px 2px rgba(255,154,31,0.6); }

/* Jugada ya elegida: el estado "seleccionado" es siempre verde éxito, no el color propio */
.move-on {
  border-color: var(--color-success);
  box-shadow: 0 0 0 3px var(--color-success), 0 0 18px 3px rgba(61,255,110,0.55);
  transform: translateY(-3px);
}
.move kbd {
  position: absolute; top: 8px; right: 10px; font-size: .6rem; font-family: 'VT323', monospace;
  color: rgba(255,255,255,0.85); background: rgba(0,0,0,0.35); border-radius: 4px; padding: 0 .3rem;
}
```

### Revelación (Reveal)

Ícono grande (52px) de cada jugada, separados por un "VS" en Black Ops One con glow naranja. Si una jugada no llegó a tiempo, se muestra `?` (Black Ops One, sin emoji ⌛) en vez del ícono.

```css
.reveal-row { display: flex; justify-content: center; align-items: center; gap: 1.5rem; }
.reveal-move { display: flex; flex-direction: column; align-items: center; gap: .3rem; font-family: 'Black Ops One', cursive; font-size: .8rem; }
.reveal-icon svg { width: 52px; height: 52px; filter: drop-shadow(0 3px 0 rgba(0,0,0,0.4)); }
.reveal-pending { font-family: 'Black Ops One', cursive; font-size: 2rem; color: var(--color-muted-foreground); }
.reveal-vs { color: var(--color-accent); font-family: 'Black Ops One', cursive; font-size: 1.1rem; text-shadow: 0 0 10px rgba(255,154,31,0.5); }
```

### Badge de conexión

```css
.conn { display: inline-flex; align-items: center; gap: .45rem; font-family: 'VT323', monospace; color: var(--color-muted-foreground); }
.conn i { width: .65rem; height: .65rem; border-radius: 999px; }
.conn-connected i { background: var(--color-success); box-shadow: 0 0 6px 1px var(--color-success); }
.conn-reconnecting i { background: var(--color-accent); box-shadow: 0 0 6px 1px var(--color-accent); animation: pulse-dot 1s steps(2) infinite; }
.conn-disconnected i { background: var(--color-destructive); box-shadow: 0 0 6px 1px var(--color-destructive); }
```

### Timer de turno

```css
.timer-bar { flex: 1; height: 14px; background: var(--color-muted); border: 2px solid var(--color-border); border-radius: 999px; overflow: hidden; }
.timer-fill { height: 100%; background: var(--color-secondary); transition: width .1s linear; }
.timer-urgent .timer-fill { background: var(--color-destructive); } /* últimos 5s */
.timer-urgent .timer-num { color: var(--color-destructive); animation: pulse-dot .6s steps(2) infinite; }
```

### Toasts

```css
.toast {
  border: 2px solid var(--color-border); border-radius: 10px; padding: .7rem 1rem;
  font-family: 'VT323', monospace; color: var(--color-foreground); background: var(--color-muted);
  box-shadow: 0 6px 20px rgba(0,0,0,.5);
}
.toast-error { background: rgba(255,59,59,0.18); border-color: var(--color-destructive); color: #FFD3D3; }
```

### Cards

```css
.card {
  background: #0F172A;
  border-radius: 12px;
  padding: 24px;
  box-shadow: var(--shadow-md);
  transition: all 200ms ease;
  cursor: pointer;
}

.card:hover {
  box-shadow: var(--shadow-lg);
  transform: translateY(-2px);
}
```

### Inputs

```css
.input {
  padding: 12px 16px;
  border: 1px solid #E2E8F0;
  border-radius: 8px;
  font-size: 16px;
  transition: border-color 200ms ease;
}

.input:focus {
  border-color: #DC2626;
  outline: none;
  box-shadow: 0 0 0 3px #DC262620;
}
```

### Modals

```css
.modal-overlay {
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
}

.modal {
  background: white;
  border-radius: 16px;
  padding: 32px;
  box-shadow: var(--shadow-xl);
  max-width: 500px;
  width: 90%;
}
```

---

## Style Guidelines

**Style:** Pixel Art

**Keywords:** Retro, 8-bit, 16-bit, gaming, blocky, nostalgic, pixelated, arcade

**Best For:** Indie games, retro tools, creative portfolios, nostalgia marketing, Web3/NFT

**Key Effects:** Frame-by-frame sprite animation, blinking cursor, instant transitions, marquee text

### Page Pattern

**Pattern Name:** Hero-Centric Design

- **Conversion Strategy:** One primary CTA. Let the hero dominate the initial viewport without hiding the next content cue. Use a static hero and non-pulsing CTA when reduced motion is requested; provide video controls. Pause hero media offscreen/hidden and keep the final hero message and CTA static under reduced motion.
- **CTA Placement:** Hero dominant (center/bottom) + Sticky nav CTA
- **Section Order:** Full-bleed Hero (headline + visual) > Single value prop strip > Key benefit or proof > Primary CTA

---

## Anti-Patterns (Do NOT Use)

- ❌ Inconsistent styling
- ❌ Poor contrast ratios

### Additional Forbidden Patterns

- ❌ **Emojis as icons** — Use SVG icons (Heroicons, Lucide, Simple Icons)
- ❌ **Missing cursor:pointer** — All clickable elements must have cursor:pointer
- ❌ **Layout-shifting hovers** — Avoid scale transforms that shift layout
- ❌ **Low contrast text** — Maintain 4.5:1 minimum contrast ratio
- ❌ **Instant state changes** — Always use transitions (150-300ms)
- ❌ **Invisible focus states** — Focus states must be visible for a11y

---

## Pre-Delivery Checklist

Before delivering any UI code, verify:

- [ ] No emojis used as icons (use SVG instead)
- [ ] All icons from consistent icon set (Heroicons/Lucide)
- [ ] `cursor-pointer` on all clickable elements
- [ ] Hover states with smooth transitions (150-300ms)
- [ ] Light mode: text contrast 4.5:1 minimum
- [ ] Focus states visible for keyboard navigation
- [ ] `prefers-reduced-motion` respected
- [ ] Responsive: 375px, 768px, 1024px, 1440px
- [ ] No content hidden behind fixed navbars
- [ ] No horizontal scroll on mobile
