import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

// One project per framework, all running the same specs. A framework joins when its demo exists.
// A demo needs a `build` script (run before the tests) and a `preview` script that accepts
// `--port` and `--strictPort`, and its package must be named `kanoza-demo-<framework>`.
const demos = [
  { name: 'react', port: 4301 },
  { name: 'angular', port: 4302 },
  { name: 'vue', port: 4303 },
]
  .filter(({ name }) => existsSync(new URL(`./demos/${name}/package.json`, import.meta.url)))
  .map(({ name, port }) => ({ name, port, url: `http://localhost:${port}` }));

export default defineConfig({
  testDir: './e2e',
  // One at a time, so that the render time budget is not measured on a busy machine.
  workers: 1,
  forbidOnly: true,
  reporter: 'list',
  use: { trace: 'retain-on-failure' },
  projects: demos.map(({ name, url }) => ({ name, use: { ...devices['Desktop Chrome'], baseURL: url } })),
  webServer: demos.map(({ name, port, url }) => ({
    command: `corepack pnpm --filter kanoza-demo-${name} run preview --port ${port} --strictPort`,
    url,
    reuseExistingServer: false,
  })),
});
