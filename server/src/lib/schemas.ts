import { z } from 'zod';
import { LIMITS } from '../../../shared/types.js';

/** Quita caracteres de control y normaliza espacios. */
export function sanitizeText(s: string): string {
  // eslint-disable-next-line no-control-regex
  return s.replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ').replace(/\s+/g, ' ').trim();
}

const color = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const loginSchema = z
  .object({
    name: z.string().max(100).optional(),
    color: color.optional(),
    token: z.string().min(10).max(200).optional(),
  })
  .strict();

export const roomConfigSchema = z
  .object({
    name: z.string().max(100),
    rounds: z.union([z.literal(1), z.literal(3), z.literal(5), z.literal(7)]),
    turnSeconds: z.number().int().min(LIMITS.turnMin).max(LIMITS.turnMax),
  })
  .strict();

export const createRoomSchema = z.object({ config: roomConfigSchema }).strict();

export const joinRoomSchema = z
  .object({ code: z.string().min(3).max(10), color: color.optional() })
  .strict();

export const moveSchema = z
  .object({ move: z.enum(['rock', 'paper', 'scissors']) })
  .strict();

export const chatSchema = z.object({ text: z.string().max(1000) }).strict();
