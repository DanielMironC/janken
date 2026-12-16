import type { Move } from '../../../../shared/types';

/** Íconos planos (sin emoji) para cada jugada, con contorno duro como el resto del HUD. */

export function RockIcon() {
  return (
    <svg viewBox="0 0 48 48" width="34" height="34" aria-hidden focusable="false">
      <path
        d="M24 4 L40 13 V31 L24 44 L8 31 V13 Z"
        fill="#FFFFFF"
        stroke="#000000"
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PaperIcon() {
  return (
    <svg viewBox="0 0 48 48" width="34" height="34" aria-hidden focusable="false">
      <path
        d="M9 4 H29 L39 14 V44 H9 Z"
        fill="#FFFFFF"
        stroke="#000000"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M29 4 L29 14 L39 14 Z" fill="#00000026" stroke="#000000" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

export function ScissorsIcon() {
  return (
    <svg viewBox="0 0 48 48" width="34" height="34" aria-hidden focusable="false">
      <path
        d="M15 32 L41 6 M33 32 L7 6"
        fill="none"
        stroke="#000000"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M15 32 L41 6 M33 32 L7 6"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <circle cx="12" cy="36" r="7" fill="#FFFFFF" stroke="#000000" strokeWidth="3" />
      <circle cx="36" cy="36" r="7" fill="#FFFFFF" stroke="#000000" strokeWidth="3" />
    </svg>
  );
}

export const MOVE_ICON: Record<Move, () => JSX.Element> = {
  rock: RockIcon,
  paper: PaperIcon,
  scissors: ScissorsIcon,
};
