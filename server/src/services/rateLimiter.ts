/** Ventana deslizante en memoria. */
export class RateLimiter {
  private hits = new Map<string, number[]>();

  /** true si la acción está permitida (y la registra). */
  allow(key: string, limit: number, windowMs: number): boolean {
    const now = Date.now();
    const arr = (this.hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (arr.length >= limit) {
      this.hits.set(key, arr);
      return false;
    }
    arr.push(now);
    this.hits.set(key, arr);
    return true;
  }

  forget(key: string) {
    this.hits.delete(key);
  }
}
