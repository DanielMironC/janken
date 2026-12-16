/** Luminancia relativa WCAG de un color #RRGGBB. */
export function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

export function contrastRatio(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/** Texto negro o blanco, el que dé más contraste sobre `bg` (siempre ≥ 4.5 con negro/blanco salvo grises medios extremos). */
export function textColorFor(bg: string): '#000000' | '#ffffff' {
  return contrastRatio(bg, '#000000') >= contrastRatio(bg, '#ffffff') ? '#000000' : '#ffffff';
}

/**
 * Aclara (percent > 0) u oscurece (percent < 0) un color #RRGGBB mezclándolo con blanco/negro.
 * Es la misma receta de bandas posterizadas de los botones arcade (MASTER.md), pero aplicada
 * al color que cada jugador elige libremente, no a una paleta fija.
 */
export function shade(hex: string, percent: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const target = percent < 0 ? 0 : 255;
  const amount = Math.min(1, Math.abs(percent) / 100);
  const mix = (c: number) => Math.max(0, Math.min(255, Math.round(c + (target - c) * amount)));
  return '#' + [mix(r), mix(g), mix(b)].map((c) => c.toString(16).padStart(2, '0')).join('');
}

/** Bandas del gradiente posterizado (avatar/carta) derivadas del color elegido por el jugador. */
export function pixelShades(base: string) {
  return {
    c1: shade(base, 35),   // banda superior clara
    c2: base,               // color elegido
    c3: shade(base, -25),  // banda inferior
    c4: shade(base, -45),  // borde/sombra
  };
}
