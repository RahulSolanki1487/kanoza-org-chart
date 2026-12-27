// tsc copies the extensionless relative imports of the sources into the declarations, which consumers on
// moduleResolution node16 or nodenext cannot resolve. This adds the extensions to the built files.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const RELATIVE_IMPORT = /(\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)(['"])(\.{1,2}(?:\/[^'"]*)?)\2/g;

function withExtension(file, specifier) {
  const target = resolve(dirname(file), specifier);
  if (existsSync(`${target}.d.ts`)) return `${specifier}.js`;
  if (existsSync(join(target, 'index.d.ts'))) return `${specifier.replace(/\/$/, '')}/index.js`;
  if (specifier.endsWith('.js') && existsSync(target.replace(/\.js$/, '.d.ts'))) return specifier;
  throw new Error(`${file}: no declarations for "${specifier}"`);
}

const root = process.argv[2];
for (const entry of readdirSync(root, { recursive: true })) {
  if (!entry.endsWith('.d.ts')) continue;
  const file = join(root, entry);
  const source = readFileSync(file, 'utf8');
  const fixed = source.replace(
    RELATIVE_IMPORT,
    (_, keyword, quote, specifier) => `${keyword}${quote}${withExtension(file, specifier)}${quote}`,
  );
  if (fixed !== source) writeFileSync(file, fixed);
}
