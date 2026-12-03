import { execSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import path from 'node:path';

export default function setup() {
  const db = path.resolve(__dirname, 'test.db');
  rmSync(db, { force: true });
  execSync('npx prisma db push --schema prisma/schema.sqlite.prisma --skip-generate --accept-data-loss', {
    stdio: 'pipe',
    env: { ...process.env, DATABASE_URL: `file:${db}` },
  });
  return () => rmSync(db, { force: true });
}
