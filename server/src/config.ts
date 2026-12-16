import { LIMITS } from '../../shared/types.js';

export interface Timing {
  countdownMs: number;
  resultPauseMs: number;
  inactivityMs: number;
  inactivityWarnMs: number;
  graceMs: number;
  /** Multiplicador aplicado a la duración del turno (1 en producción) */
  turnScale: number;
}

export function makeTiming(scale = 1): Timing {
  return {
    countdownMs: LIMITS.countdownMs * scale,
    resultPauseMs: LIMITS.resultPauseMs * scale,
    inactivityMs: LIMITS.inactivityMs * scale,
    inactivityWarnMs: LIMITS.inactivityWarnMs * scale,
    graceMs: LIMITS.graceMs * scale,
    turnScale: scale,
  };
}

export interface AppConfig {
  port: number;
  clientOrigins: string[];
  timing: Timing;
  /** Carpeta del build del cliente, si se sirve desde el mismo proceso */
  staticDir?: string;
}

/** TIMING_SCALE (p. ej. 0.01) acelera todos los tiempos: solo para pruebas/E2E. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const scale = Number(env.TIMING_SCALE ?? 1);
  return {
    port: Number(env.PORT ?? 3001),
    clientOrigins: (env.CLIENT_ORIGIN ?? 'http://localhost:5173').split(',').map((s) => s.trim()),
    timing: makeTiming(Number.isFinite(scale) && scale > 0 ? scale : 1),
    staticDir: env.STATIC_DIR,
  };
}
