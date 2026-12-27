# Releasing

Publishing cannot be undone: a version number is never reusable, even after unpublishing.

## Once

1. Create an account at npmjs.com and turn on two-factor authentication.
2. Run `npm login`.

## First release (from your machine)

npm's trusted publishing is set up on a package's settings page, so the packages have to exist first.

1. Check that the names are still free: `node scripts/check-names.mjs`
2. On an up-to-date `main`, rehearse (runs local CI, uploads nothing): `node scripts/release.mjs`
3. Publish: `node scripts/release.mjs --publish --otp=123456`, with the code from your authenticator. CI runs first, so
   the code may expire; run the command again with a new one. Versions already on npm are skipped.
4. Tag it: `git tag v1.0.0` and `git push origin v1.0.0`. The workflow finds these versions on npm and uploads nothing.

## Connect npm to GitHub (once, before the second release)

On npmjs.com, for each of the four packages: package, Settings, Trusted publishing, GitHub Actions.

| Field | Value |
|---|---|
| Organization or user | `RahulSolanki1487` |
| Repository | `kanoza-org-chart` |
| Workflow filename | `publish.yml` |
| Environment | leave empty |
| Allowed actions | tick **npm publish** |

A new connection expires unless it publishes within 2 days, so do this when the next version is ready. No npm token is
stored in GitHub. After the first successful run, set each package's publishing access to require two-factor
authentication and disallow tokens.

## Later releases (from GitHub)

1. Set the same `version` in `packages/{core,react,vue,angular}/package.json`, add its section to `CHANGELOG.md`, and
   merge to `main`.
2. On an up-to-date `main`, tag and push, for example `git tag v1.0.1` and `git push origin v1.0.1`.
3. Watch the `publish` workflow under the Actions tab. If it fails part way, re-run it.

Anyone who can push a `v*` tag can publish, so keep write access to the repository limited.

Do not run `npm publish`: it would upload `workspace:` dependency versions that nobody can install. A check in each
package stops it.
