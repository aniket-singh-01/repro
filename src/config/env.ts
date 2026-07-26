function required(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value.trim();
}

export const env = {
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: () => required('DATABASE_URL'),
  redisUrl: () => required('REDIS_URL'),
  cursorApiKey: () => required('CURSOR_API_KEY'),
  cursorModel: process.env.CURSOR_MODEL ?? 'composer-2.5',
  /// Global brake across every project, independent of per-project budgets.
  maxConcurrentRuns: Number(process.env.MAX_CONCURRENT_RUNS ?? 2),
};
