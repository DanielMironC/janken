import { describe, expect, it } from 'vitest';
import { PALETTE } from '../src/lib/palette';
import { contrastRatio, textColorFor } from '../src/lib/contrast';

describe('contraste de la carta', () => {
  it('elige negro sobre fondos claros y blanco sobre oscuros', () => {
    expect(textColorFor('#ffffff')).toBe('#000000');
    expect(textColorFor('#e9c46a')).toBe('#000000');
    expect(textColorFor('#000000')).toBe('#ffffff');
    expect(textColorFor('#1d3557')).toBe('#ffffff');
  });
  it('toda la paleta cumple WCAG AA (≥ 4.5:1) con el texto elegido', () => {
    for (const c of PALETTE) expect(contrastRatio(c, textColorFor(c))).toBeGreaterThanOrEqual(4.5);
  });
  it('ratio conocido: negro sobre blanco = 21', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0);
  });
});
