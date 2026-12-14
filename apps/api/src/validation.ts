import { z } from 'zod';
import {
  CONTENT_STATUSES,
  CONTENT_TYPES,
  TYPE_CATEGORY_SET,
  type ContentStatus,
  type ContentType,
} from './constants.js';
import { errors } from './errors.js';

const typeSchema = z.enum(CONTENT_TYPES);
export function validPair(type: string, category: string): boolean {
  return TYPE_CATEGORY_SET.has(`${type}:${category}`);
}

// Structured content blocks (item 7). Discriminated union; unknown block
// types/fields are rejected by .strict() so arbitrary JSON cannot be smuggled
// into the jsonb column.
const blockId = z.string().trim().min(1).max(64).optional();
const blockSchema = z.discriminatedUnion('type', [
  z.object({ id: blockId, type: z.literal('paragraph'), text: z.string().trim().min(1).max(10000) }).strict(),
  z.object({ id: blockId, type: z.literal('heading'), level: z.union([z.literal(2), z.literal(3)]), text: z.string().trim().min(1).max(200) }).strict(),
  z.object({ id: blockId, type: z.literal('image'), url: z.string().url().max(500), caption: z.string().trim().max(200).optional(), alt: z.string().trim().max(200).optional() }).strict(),
  z.object({ id: blockId, type: z.literal('timeline'), items: z.array(z.object({ date: z.string().trim().max(40), title: z.string().trim().max(200), description: z.string().trim().max(2000).optional() }).strict()).min(1).max(50) }).strict(),
  z.object({ id: blockId, type: z.literal('faq'), items: z.array(z.object({ question: z.string().trim().min(1).max(300), answer: z.string().trim().min(1).max(5000) }).strict()).min(1).max(50) }).strict(),
  z.object({ id: blockId, type: z.literal('table'), headers: z.array(z.string().trim().max(100)).min(1).max(12), rows: z.array(z.array(z.string().trim().max(1000))).min(1).max(100) }).strict(),
  z.object({ id: blockId, type: z.literal('schedule'), items: z.array(z.object({ time: z.string().trim().max(40), title: z.string().trim().max(200), location: z.string().trim().max(200).optional() }).strict()).min(1).max(50) }).strict(),
]);
export const blocksSchema = z.array(blockSchema).max(100).optional();

export const contentCreateSchema = z
  .object({
    type: typeSchema,
    category: z.string().trim().min(1).max(40),
    title: z.string().trim().min(1).max(120),
    summary: z.string().max(300).optional(),
    body: z.string().max(20_000).default(''),
    blocks: blocksSchema,
    isDemo: z.boolean().default(true),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (!validPair(value.type, value.category)) {
      ctx.addIssue({ code: 'custom', path: ['category'], message: 'type and category are not a valid pair' });
    }
  });

export const contentPatchSchema = z
  .object({
    type: typeSchema.optional(),
    category: z.string().trim().min(1).max(40).optional(),
    title: z.string().trim().min(1).max(120).optional(),
    summary: z.string().max(300).nullable().optional(),
    body: z.string().max(20_000).optional(),
    blocks: blocksSchema.nullable().optional(),
    isDemo: z.boolean().optional(),
    version: z.number().int().positive(),
  })
  .strict();

export const versionSchema = z.object({ version: z.number().int().positive() }).strict();
export const rejectSchema = z
  .object({ version: z.number().int().positive(), reason: z.string().trim().min(1).max(500) })
  .strict();

export const loginSchema = z
  .object({ username: z.string().trim().min(1).max(100), password: z.string().min(1).max(200) })
  .strict();

export const inquirySchema = z
  .object({
    kind: z.enum(['consultation', 'visit']),
    testName: z.string().trim().min(1).max(40),
    testContact: z.string().trim().min(1).max(100),
    message: z.string().max(500).optional(),
    isTest: z.literal(true),
  })
  .strict();

export const paginationSchema = z.object({
  page: z.number().int().positive().default(1),
  pageSize: z.number().int().positive().max(100).default(20),
});

export function parsePagination(query: Record<string, unknown>): { page: number; pageSize: number; offset: number } {
  const page = parsePositiveInt(query.page, 1);
  const pageSize = parsePositiveInt(query.pageSize, 20);
  if (page < 1 || pageSize < 1 || pageSize > 100) throw errors.validation('Invalid pagination');
  return { page, pageSize, offset: (page - 1) * pageSize };
}

function parsePositiveInt(value: unknown, fallback: number): number {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !/^\d+$/.test(value)) throw errors.validation('Invalid pagination');
  return Number(value);
}

export function parseStatus(value: unknown): ContentStatus | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || !(CONTENT_STATUSES as readonly string[]).includes(value)) {
    throw errors.validation('Invalid status');
  }
  return value as ContentStatus;
}

export function parseType(value: unknown): ContentType | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || !(CONTENT_TYPES as readonly string[]).includes(value)) {
    throw errors.validation('Invalid content type');
  }
  return value as ContentType;
}

export function requireString(value: unknown, name: string): string {
  if (typeof value !== 'string' || value.length === 0) throw errors.validation(`${name} is required`);
  return value;
}

// Search keyword: trimmed, bounded, and escaped for ILIKE. The DB uses
// parameterized queries, so this only normalizes length and wildcard chars.
export function parseKeyword(value: unknown): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') throw errors.validation('keyword must be a string');
  const trimmed = value.trim();
  if (trimmed.length === 0) return undefined;
  if (trimmed.length > 120) throw errors.validation('keyword must be at most 120 characters');
  return trimmed;
}

// Year-month filter, e.g. "2026-12". Returns [start, end) UTC bounds.
export function parseYearMonth(value: unknown): { start: Date; end: Date } | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
    throw errors.validation('publishedMonth must be YYYY-MM');
  }
  const [year, month] = value.split('-').map(Number) as [number, number];
  const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0));
  const end = new Date(Date.UTC(year, month, 1, 0, 0, 0));
  return { start, end };
}

// ISO date-time range for admin list filters (updatedAt / publishedAt).
export function parseDateRange(value: unknown, name: string): Date | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') throw errors.validation(`${name} must be an ISO date`);
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw errors.validation(`${name} must be an ISO date`);
  return date;
}
