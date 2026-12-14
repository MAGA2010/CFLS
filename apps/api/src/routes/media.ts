import { createReadStream } from 'node:fs';
import { mkdir, writeFile, stat } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import type { FastifyInstance } from 'fastify';
import type { AppConfig } from '../config.js';
import type { Database } from '../db.js';
import { errors } from '../errors.js';
import { requireAuth } from '../security.js';

const ALLOWED_TYPES: Record<string, { ext: string; maxBytes: number }> = {
  'image/png': { ext: 'png', maxBytes: 5 * 1024 * 1024 },
  'image/jpeg': { ext: 'jpg', maxBytes: 5 * 1024 * 1024 },
  'image/webp': { ext: 'webp', maxBytes: 5 * 1024 * 1024 },
};

// Magic-byte sniffing so a renamed .png cannot smuggle a non-image payload.
const MAGIC: Array<{ type: string; bytes: number[]; offset?: number }> = [
  { type: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47] },
  { type: 'image/jpeg', bytes: [0xff, 0xd8, 0xff] },
  { type: 'image/webp', bytes: [0x52, 0x49, 0x46, 0x46], offset: 0 }, // RIFF; WEBP checked at bytes 8-11
];

function sniffImageType(buffer: Buffer): string | null {
  for (const candidate of MAGIC) {
    const offset = candidate.offset ?? 0;
    if (candidate.bytes.every((byte, i) => buffer[offset + i] === byte)) {
      if (candidate.type === 'image/webp') {
        if (buffer.subarray(8, 12).toString('ascii') !== 'WEBP') continue;
      }
      return candidate.type;
    }
  }
  return null;
}

export async function mediaRoutes(app: FastifyInstance, db: Database, config: AppConfig): Promise<void> {
  const uploadDir = path.resolve(process.cwd(), 'var', 'media');
  await mkdir(uploadDir, { recursive: true });

  // Admin upload (editor/admin). Multipart field name: "file".
  app.post('/v1/admin/media', async (request, reply) => {
    const auth = await requireAuth(db, request, reply, config, 'content.create', { write: true });
    const file = await request.file();
    if (!file) throw errors.validation('A file field named "file" is required');

    const declaredType = file.mimetype;
    const rule = ALLOWED_TYPES[declaredType];
    if (!rule) throw errors.validation('Only PNG, JPEG and WebP images up to 5MB are allowed');

    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of file.file) {
      size += chunk.length;
      if (size > rule.maxBytes) {
        file.file.destroy();
        throw errors.validation('Image exceeds 5MB limit');
      }
      chunks.push(chunk as Buffer);
    }
    const buffer = Buffer.concat(chunks);
    if (buffer.length === 0) throw errors.validation('Uploaded file is empty');

    const sniffed = sniffImageType(buffer);
    if (!sniffed || sniffed !== declaredType) {
      throw errors.validation('File content does not match its declared image type');
    }

    const id = randomUUID();
    const storageKey = `${id}.${rule.ext}`;
    await writeFile(path.join(uploadDir, storageKey), buffer);
    await db.query(
      `INSERT INTO media_assets (id, owner_id, filename, content_type, size_bytes, storage_key)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [id, auth.user.id, file.filename.slice(0, 200), declaredType, buffer.length, storageKey],
    );
    return reply.status(201).send({
      data: { id, filename: file.filename, contentType: declaredType, sizeBytes: buffer.length, url: `/v1/public/media/${id}` },
      requestId: request.id,
    });
  });

  // Admin list.
  app.get('/v1/admin/media', async (request, reply) => {
    await requireAuth(db, request, reply, config, 'content.list');
    const result = await db.query<{
      id: string; owner_id: string; filename: string; content_type: string; size_bytes: number; created_at: string | Date;
    }>(`SELECT id, owner_id, filename, content_type, size_bytes, created_at FROM media_assets ORDER BY created_at DESC LIMIT 100`);
    return reply.send({
      data: result.rows.map((row) => ({
        id: row.id,
        ownerId: row.owner_id,
        filename: row.filename,
        contentType: row.content_type,
        sizeBytes: row.size_bytes,
        url: `/v1/public/media/${row.id}`,
        createdAt: new Date(row.created_at).toISOString(),
      })),
      requestId: request.id,
    });
  });

  // Public read (no auth): only images we stored, streamed with correct type.
  app.get('/v1/public/media/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw errors.notFound();
    const result = await db.query<{ storage_key: string; content_type: string }>(
      'SELECT storage_key, content_type FROM media_assets WHERE id = $1',
      [id],
    );
    const asset = result.rows[0];
    if (!asset) throw errors.notFound();
    const filePath = path.join(uploadDir, path.basename(asset.storage_key));
    try {
      await stat(filePath);
    } catch {
      throw errors.notFound();
    }
    reply.header('content-type', asset.content_type);
    reply.header('cache-control', 'public, max-age=31536000, immutable');
    return reply.send(createReadStream(filePath));
  });
}
