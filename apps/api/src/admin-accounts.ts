import { randomBytes, randomUUID } from 'node:crypto';
import { loadConfig } from './config.js';
import { CONTENT_TYPES, ROLES, TYPE_CATEGORY_SET } from './constants.js';
import { createDatabase } from './db.js';
import { runMigrations } from './migrate.js';
import { hashPassword } from './security.js';

/**
 * Local/staging-only account management CLI (item 13). Never runs against
 * production. Examples:
 *
 *   pnpm --filter @cfls/api accounts:create --username demo-editor --roles editor --categories news:updates
 *   pnpm --filter @cfls/api accounts:disable --username demo-editor
 *   pnpm --filter @cfls/api accounts:reset-password --username demo-editor
 *
 * Categories are "type:category" pairs; an empty --categories list means the
 * account is not restricted (admins/reviewers see all). Column-level grants
 * are stored in user_category_grants (see migration 002).
 */

interface ParsedArgs {
  command: 'create' | 'disable' | 'reset-password';
  username: string | undefined;
  roles: string[];
  categories: string[];
}

function splitList(value: string | undefined): string[] {
  return value ? value.split(',').map((item) => item.trim()).filter(Boolean) : [];
}

function parseArgs(argv: string[]): ParsedArgs {
  const command = argv[0] as ParsedArgs['command'];
  if (!['create', 'disable', 'reset-password'].includes(command)) {
    throw new Error('Usage: accounts:create|disable|reset-password --username <name> [--roles a,b] [--categories t:c,...]');
  }
  const get = (flag: string): string | undefined => {
    const index = argv.indexOf(flag);
    return index >= 0 ? argv[index + 1] : undefined;
  };
  return {
    command,
    username: get('--username'),
    roles: splitList(get('--roles')),
    categories: splitList(get('--categories')),
  };
}

async function main(): Promise<void> {
  const config = loadConfig();
  if (config.nodeEnv === 'production') {
    throw new Error('Account management is forbidden in production');
  }
  const args = parseArgs(process.argv.slice(2));
  if (!args.username) throw new Error('--username is required');
  if (args.command === 'create' && args.roles.length === 0) {
    throw new Error('create requires at least one --roles value');
  }
  for (const role of args.roles) {
    if (!ROLES.includes(role as (typeof ROLES)[number])) throw new Error(`Invalid role: ${role}`);
  }
  for (const pair of args.categories) {
    if (!TYPE_CATEGORY_SET.has(pair)) throw new Error(`Invalid type:category pair: ${pair}`);
  }
  // Keep CONTENT_TYPES referenced for future type-level validation clarity.
  void CONTENT_TYPES;

  const db = await createDatabase(config.databaseUrl);
  try {
    await runMigrations(db);
    const existing = await db.query<{ id: string; status: string }>(
      'SELECT id, status FROM users WHERE lower(username) = lower($1)',
      [args.username],
    );

    if (args.command === 'create') {
      if (existing.rowCount > 0) throw new Error(`Username already exists: ${args.username}`);
      const password = randomBytes(12).toString('base64url');
      const userId = randomUUID();
      await db.transaction(async (tx) => {
        await tx.query(
          'INSERT INTO users (id, username, password_hash, status) VALUES ($1,$2,$3,$4)',
          [userId, args.username, await hashPassword(password), 'active'],
        );
        for (const role of args.roles) {
          await tx.query('INSERT INTO user_roles (user_id, role) VALUES ($1,$2) ON CONFLICT DO NOTHING', [userId, role]);
        }
        for (const pair of args.categories) {
          const [type, category] = pair.split(':');
          await tx.query(
            'INSERT INTO user_category_grants (user_id, type, category) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING',
            [userId, type, category],
          );
        }
      });
      process.stdout.write(
        `${JSON.stringify({ command: 'create', username: args.username, roles: args.roles, categories: args.categories, password }, null, 2)}\n`,
      );
      return;
    }

    if (existing.rowCount === 0) throw new Error(`User not found: ${args.username}`);
    const userId = existing.rows[0]!.id;

    if (args.command === 'disable') {
      await db.query("UPDATE users SET status='disabled', updated_at=now() WHERE id=$1", [userId]);
      await db.query('UPDATE sessions SET revoked_at=now() WHERE user_id=$1 AND revoked_at IS NULL', [userId]);
      process.stdout.write(`${JSON.stringify({ command: 'disable', username: args.username })}\n`);
      return;
    }

    // reset-password
    const password = randomBytes(12).toString('base64url');
    await db.query('UPDATE users SET password_hash=$1, updated_at=now() WHERE id=$2', [
      await hashPassword(password),
      userId,
    ]);
    await db.query('UPDATE sessions SET revoked_at=now() WHERE user_id=$1 AND revoked_at IS NULL', [userId]);
    process.stdout.write(`${JSON.stringify({ command: 'reset-password', username: args.username, password }, null, 2)}\n`);
  } finally {
    await db.close();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : 'Account management failed'}\n`);
  process.exitCode = 1;
});
