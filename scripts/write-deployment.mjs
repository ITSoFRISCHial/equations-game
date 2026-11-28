// Writes <output>/deployment.json so `deploy-cloudflare wait --production` can verify the live commit.
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const dir = process.argv[2] || 'dist';
let commit = process.env.WORKERS_CI_COMMIT_SHA;
if (!commit) {
  try { commit = execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); }
  catch { commit = 'unknown'; }
}
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, 'deployment.json'), JSON.stringify({ commit, builtAt: new Date().toISOString() }) + '\n');
