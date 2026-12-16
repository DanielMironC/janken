import { randomInt } from 'node:crypto';

// Sin 0/O/1/I para que el código sea legible al dictarlo.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateCode(length = 5, exists: (c: string) => boolean = () => false): string {
  for (;;) {
    let c = '';
    for (let i = 0; i < length; i++) c += ALPHABET[randomInt(ALPHABET.length)];
    if (!exists(c)) return c;
  }
}
