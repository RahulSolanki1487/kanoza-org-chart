// Manual step before the first publish: are the four package names still free on the npm registry?
// Run with `node scripts/check-names.mjs`. It only reads, and it is not part of CI.
const NAMES = ['core', 'angular', 'react', 'vue'].map((part) => `kanoza-orgchart-${part}`);
const REPORTS = { 404: 'free', 200: 'TAKEN' };

let allFree = true;
for (const name of NAMES) {
  let report;
  try {
    const { status } = await fetch(`https://registry.npmjs.org/${name}`, { signal: AbortSignal.timeout(10_000) });
    report = REPORTS[status] ?? `unknown (HTTP ${status})`;
  } catch (error) {
    report = `unknown (${error.message})`;
  }
  allFree &&= report === 'free';
  console.log(`${name}: ${report}`);
}
process.exitCode = allFree ? 0 : 1;
