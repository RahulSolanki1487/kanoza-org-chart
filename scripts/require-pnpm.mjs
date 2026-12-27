// Runs before every publish. Only pnpm rewrites `workspace:` versions and honours
// `publishConfig.directory`, so a package published by npm or yarn would be broken.
if (!process.env.npm_config_user_agent?.startsWith('pnpm/')) {
  console.error('Do not publish with npm or yarn. Use `node scripts/release.mjs` (see RELEASING.md).');
  process.exit(1);
}
