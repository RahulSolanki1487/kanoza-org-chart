// Publishes the packed packages with npm, core first. Used by .github/workflows/publish.yml.
//   node scripts/publish-tarballs.mjs <folder> [--dry-run]
// A version that is already on npm is skipped, so a failed release can simply be run again.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const PACKAGES = ['core', 'react', 'vue', 'angular'];
const [folder, ...flags] = process.argv.slice(2);
const dryRun = flags.includes('--dry-run');

function fail(message) {
  console.error(`[publish] ${message}`);
  process.exit(1);
}

if (!folder) fail('give the folder that holds the tarballs');

const releases = PACKAGES.map((dir) => {
  const manifest = new URL(`../packages/${dir}/package.json`, import.meta.url);
  const { name, version } = JSON.parse(readFileSync(manifest, 'utf8'));
  return { name, version, file: resolve(join(folder, `${name}-${version}.tgz`)) };
});

// Everything is checked before the first upload, which cannot be undone.
const [{ version }] = releases;
if (releases.some((release) => release.version !== version)) fail('the packages have different versions');
const { GITHUB_REF_TYPE, GITHUB_REF_NAME } = process.env;
if (GITHUB_REF_TYPE === 'tag' && GITHUB_REF_NAME !== `v${version}`) {
  fail(`the tag is ${GITHUB_REF_NAME}, but the packages are at ${version}`);
}
const missing = releases.filter(({ file }) => !existsSync(file));
if (missing.length) fail(`missing tarballs: ${missing.map(({ file }) => file).join(', ')}`);

for (const { name, file } of releases) {
  const { status } = await fetch(`https://registry.npmjs.org/${name}/${version}`, {
    signal: AbortSignal.timeout(10_000),
  });
  if (status === 200) {
    console.log(`[publish] ${name}@${version} is already on npm; skipped`);
    continue;
  }
  if (status !== 404) fail(`cannot tell whether ${name}@${version} is on npm (HTTP ${status})`);
  const command = `npm publish "${file}" --access public${dryRun ? ' --dry-run' : ''}`;
  if (spawnSync(command, { shell: true, stdio: 'inherit' }).status !== 0) fail(`failed: ${name}@${version}`);
}
console.log(`[publish] ${dryRun ? 'dry run passed; nothing was uploaded' : 'done'}`);
