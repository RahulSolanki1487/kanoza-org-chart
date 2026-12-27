# Releasing

Publishing cannot be undone: a version number is never reusable, even after unpublishing.

## Once

1. Create an account at npmjs.com and turn on two-factor authentication.
2. Run `npm login`.

## Each release

1. Set the same `version` in `packages/{core,react,vue,angular}/package.json`, add its section to `CHANGELOG.md`, and
   merge to `main`.
2. For the first release only, check that the names are still free: `node scripts/check-names.mjs`.
3. Rehearse (runs local CI, uploads nothing): `node scripts/release.mjs`
4. Publish: `node scripts/release.mjs --publish --otp=123456`, with the code from your authenticator. CI runs first, so
   the code may expire; pnpm then asks again or fails, and you can run the command again. Versions already on npm are
   skipped.
5. Tag it: `git tag v0.1.0` and `git push origin v0.1.0`.

Do not run `npm publish`: it would upload `workspace:` dependency versions that nobody can install. A check in each
package stops it.
