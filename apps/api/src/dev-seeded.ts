import { buildApp } from './app.js';
import { loadConfig } from './config.js';
import { createDatabase } from './db.js';
import { runMigrations } from './migrate.js';
import { seed } from './seed.js';

/**
 * One-command local demo bootstrap: migrate -> seed synthetic data -> listen,
 * all in the SAME process. Unlike `pnpm dev` + a separate `pnpm seed:local`,
 * this keeps the seeded accounts alive when DATABASE_URL=memory:// (PGlite is
 * process-bound), so a fresh clone can log in within two commands without
 * Docker or PostgreSQL.
 *
 * Local/staging only. The seed itself hard-rejects production.
 */
async function main(): Promise<void> {
  const config = loadConfig();
  if (config.nodeEnv === 'production') {
    throw new Error('dev:seeded is forbidden in production');
  }
  const db = await createDatabase(config.databaseUrl);
  try {
    const migrated = await runMigrations(db);
    const credentials = await seed(db, config.nodeEnv);
    const app = await buildApp({ config, db });

    // Print the one-time synthetic credentials to stdout only. They are never
    // logged by the request logger (the seed output is separate from pino).
    process.stdout.write(
      `${JSON.stringify(
        {
          mode: 'dev:seeded',
          environment: config.nodeEnv,
          migrated,
          accounts: credentials,
          login: `POST http://127.0.0.1:${config.port}/v1/admin/sessions`,
          note: 'Synthetic local accounts only; passwords are printed once.',
        },
        null,
        2,
      )}\n`,
    );

    const shutdown = async (signal: string) => {
      app.log.info({ signal }, 'shutting down');
      await app.close();
      await db.close();
      process.exit(0);
    };
    process.once('SIGINT', () => void shutdown('SIGINT'));
    process.once('SIGTERM', () => void shutdown('SIGTERM'));

    await app.listen({ host: '127.0.0.1', port: config.port });
  } catch (error) {
    await db.close();
    throw error;
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : 'dev:seeded failed'}\n`);
  process.exitCode = 1;
});
