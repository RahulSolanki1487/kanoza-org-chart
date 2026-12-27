// Local CI: runs each step in order and stops at the first failure.
// Add later checks (e2e, package checks) to the end of `steps`.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const steps = [
  { name: 'install', command: 'corepack pnpm install --frozen-lockfile' },
  { name: 'lint', command: 'corepack pnpm run lint' },
  { name: 'typecheck', command: 'corepack pnpm run typecheck' },
  { name: 'test', command: 'corepack pnpm run test' },
  { name: 'build', command: 'corepack pnpm run build' },
];

const cwd = fileURLToPath(new URL('..', import.meta.url));
const env = { ...process.env, COREPACK_ENABLE_DOWNLOAD_PROMPT: '0' };

for (const { name, command } of steps) {
  console.log(`\n[ci] ${name}: ${command}`);
  const { status } = spawnSync(command, { cwd, env, shell: true, stdio: 'inherit' });
  if (status !== 0) {
    console.error(`\n[ci] failed at step "${name}"`);
    process.exit(status ?? 1);
  }
}
console.log('\n[ci] all steps passed');
