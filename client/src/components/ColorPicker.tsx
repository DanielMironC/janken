import { PALETTE } from '../lib/palette';

interface Props {
  value: string;
  onChange: (c: string) => void;
  /** Colores no disponibles (p. ej. el del rival) */
  disabled?: string[];
  label?: string;
}

export function ColorPicker({ value, onChange, disabled = [], label = 'Color' }: Props) {
  const taken = disabled.map((c) => c.toLowerCase());
  return (
    <div className="colorpicker" role="radiogroup" aria-label={label}>
      {PALETTE.map((c) => {
        const off = taken.includes(c.toLowerCase());
        const selected = value.toLowerCase() === c.toLowerCase();
        return (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={c}
            disabled={off}
            className={`swatch${selected ? ' swatch-on' : ''}`}
            style={{ background: c }}
            onClick={() => onChange(c)}
          />
        );
      })}
      <label className="swatch swatch-custom" title="Otro color">
        <span aria-hidden>+</span>
        <input
          type="color"
          aria-label="Elegir otro color"
          value={value}
          onChange={(e) => !taken.includes(e.target.value.toLowerCase()) && onChange(e.target.value)}
        />
      </label>
    </div>
  );
}
