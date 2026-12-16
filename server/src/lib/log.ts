/** Log estructurado (una línea JSON). Silencioso en pruebas. Nunca registrar contenido del chat. */
export function log(msg: string, fields: Record<string, unknown> = {}, level: 'info' | 'warn' | 'error' = 'info') {
  if (process.env.NODE_ENV === 'test' || process.env.LOG_LEVEL === 'silent') return;
  console.log(JSON.stringify({ level, msg, ts: new Date().toISOString(), ...fields }));
}
