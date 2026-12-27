// Releases the four packages to npm, core first. Without `--publish` it is a dry run that uploads nothing.
//   node scripts/release.mjs                       rehearse
//   node scripts/release.mjs --publish [--otp=123456]
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const PACKAGES = ['core', 'react', 'vue', 'angular'];
const root = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const publish = args.includes('--publish');
const otp = args.find((arg) => /^--otp=\d+$/.test(arg));

function fail(message) {
  console.error(`[release] ${message}`);
  process.exit(1);
}

function run(command, options = {}) {
  const result = spawnSync(command, { cwd: root, shell: true, encoding: 'utf8', stdio: 'inherit', ...options });
  if (result.status !== 0) fail(`failed: ${command}`);
  return result.stdout?.trim() ?? '';
}

const read = (command) => run(command, { stdio: ['ignore', 'pipe', 'inherit'] });

const versions = new Set(
  PACKAGES.map((name) => JSON.parse(readFileSync(`${root}/packages/${name}/package.json`, 'utf8')).version),
);
if (versions.size !== 1) fail(`the packages have different versions: ${[...versions].join(', ')}`);
const [version] = versions;
if (!readFileSync(`${root}/CHANGELOG.md`, 'utf8').includes(`## ${version}`)) fail(`CHANGELOG.md has no "## ${version}"`);

if (publish) {
  if (read('git branch --show-current') !== 'main') fail('publish from main');
  if (read('git status --porcelain --untracked-files=no') !== '') fail('commit or stash your changes first');
  run('git fetch --quiet origin main');
  if (read('git rev-parse HEAD') !== read('git rev-parse origin/main')) fail('main differs from origin/main');
  read('npm whoami'); // Fails here, before the long CI run, when not logged in.
}

run('corepack pnpm run ci');
// The checks above replace pnpm's own git checks, which also reject untracked files.
const flags = publish ? (otp ?? '') : '--dry-run';
run(`corepack pnpm -r publish --access public --no-git-checks ${flags}`);
console.log(`\n[release] ${publish ? `published ${version}` : `dry run of ${version} passed; nothing was uploaded`}`);
