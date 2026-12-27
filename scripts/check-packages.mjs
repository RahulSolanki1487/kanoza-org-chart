// Checks the built packages: each one imports in plain Node without a DOM (server side rendering), and the
// tarball that would be published holds only what it should. Run after the build.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

const REQUIRED = ['package.json', 'README.md', 'LICENSE'];
const viteOutput = /^dist\//;
/** ng-packagr writes its output at the root of the tarball. */
const ngPackagrOutput = /^(fesm2022\/.+\.mjs(\.map)?|(.+\/)?[^/]+\.d\.ts)$/;

const packages = [
  { dir: 'core', output: viteOutput, imports: ['kanoza-orgchart-core'] },
  { dir: 'react', output: viteOutput, imports: ['kanoza-orgchart-react'] },
  { dir: 'vue', output: viteOutput, imports: ['kanoza-orgchart-vue'] },
  {
    dir: 'angular',
    output: ngPackagrOutput,
    // A partially compiled library needs the Angular linker or, as here and in JIT rendering, the compiler.
    imports: ['@angular/compiler', './dist/fesm2022/kanoza-orgchart-angular.mjs'],
  },
];

const root = fileURLToPath(new URL('..', import.meta.url));

function checkImport(cwd, imports) {
  const code = [
    "if ('window' in globalThis || 'document' in globalThis) throw new Error('A DOM is present.');",
    ...imports.map((specifier) => `await import(${JSON.stringify(specifier)});`),
  ].join('\n');
  const { status, stderr } = spawnSync(process.execPath, ['--input-type=module', '-e', code], { cwd, encoding: 'utf8' });
  return status === 0 ? [] : [`does not import in plain Node:\n${stderr}`];
}

/** The files of a gzipped tarball, by path without the leading `package/`. */
function readTarball(file) {
  const tar = gunzipSync(readFileSync(file));
  const files = new Map();
  const text = (start, length) => tar.toString('utf8', start, start + length).replace(/\0[\s\S]*$/, '');
  let longName;
  for (let offset = 0; offset + 512 <= tar.length && tar[offset] !== 0; ) {
    const size = parseInt(text(offset + 124, 12).trim() || '0', 8);
    const type = text(offset + 156, 1);
    const data = tar.subarray(offset + 512, offset + 512 + size);
    const prefix = text(offset + 345, 155);
    const name = longName ?? (prefix ? `${prefix}/` : '') + text(offset, 100);
    longName = undefined;
    // A PAX record or a GNU entry gives the name of the next file, when it is too long for the header.
    if (type === 'x') longName = /\d+ path=(.*)\n/.exec(data.toString('utf8'))?.[1];
    else if (type === 'L') longName = data.toString('utf8').replace(/\0+$/, '');
    else if (type === '0' || type === '') files.set(name.replace(/^package\//, ''), data);
    offset += 512 + Math.ceil(size / 512) * 512;
  }
  return files;
}

function checkTarball(cwd, output) {
  const destination = mkdtempSync(join(tmpdir(), 'kanoza-pack-'));
  try {
    const { status, stdout, stderr } = spawnSync(`corepack pnpm pack --pack-destination "${destination}"`, {
      cwd,
      shell: true,
      encoding: 'utf8',
    });
    if (status !== 0) return [`pnpm pack failed:\n${stdout}${stderr}`];
    const [tarball] = readdirSync(destination);
    const files = readTarball(join(destination, tarball));
    const names = [...files.keys()];
    const manifest = files.get('package.json')?.toString('utf8') ?? '';
    return [
      ...REQUIRED.filter((name) => !files.has(name)).map((name) => `tarball lacks ${name}`),
      ...names.filter((name) => !REQUIRED.includes(name) && !output.test(name)).map((name) => `tarball holds ${name}`),
      ...(names.some((name) => output.test(name)) ? [] : ['tarball holds no build output']),
      ...(manifest.includes('workspace:') ? ['packed package.json still uses the workspace: protocol'] : []),
    ];
  } finally {
    rmSync(destination, { recursive: true, force: true });
  }
}

let failed = false;
for (const { dir, output, imports } of packages) {
  const cwd = join(root, 'packages', dir);
  const problems = [...checkImport(cwd, imports), ...checkTarball(cwd, output)];
  console.log(`[packages] ${dir}: ${problems.length ? 'FAILED' : 'ok'}`);
  for (const problem of problems) console.error(`  ${problem}`);
  failed ||= problems.length > 0;
}
process.exit(failed ? 1 : 0);
