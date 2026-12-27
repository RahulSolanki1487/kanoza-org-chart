# Releasing

Publishing cannot be undone: a version number is never reusable, even after unpublishing.

## First release

npm's trusted publishing is set up on a package's settings page, so the packages have to exist first. Publish them with
a token, from GitHub.

1. On npmjs.com, create a granular access token: **read and write** (publish), **all packages** (new packages cannot be
   picked one by one), **bypass two-factor authentication** on, and a short expiry.
2. Save it in the GitHub repository as the Actions secret `NPM_TOKEN`.
3. On an up-to-date `main`: `git tag v1.0.0` and `git push origin v1.0.0`.
4. Watch the `publish` workflow under the Actions tab. If it fails part way, re-run it.

npm has announced that such tokens lose direct publishing in January 2027. From then, publish from your machine
instead: `npm login`, then `node scripts/release.mjs --publish --otp=123456`.

## Connect npm to GitHub (once, before the second release)

On npmjs.com, for each of the four packages: package, Settings, Trusted publishing, GitHub Actions.

| Field | Value |
|---|---|
| Organization or user | `RahulSolanki1487` |
| Repository | `kanoza-org-chart` |
| Workflow filename | `publish.yml` |
| Environment | leave empty |
| Allowed actions | tick **npm publish** |

A new connection expires unless it publishes within 2 days, so do this when the next version is ready. After the first
successful run, delete the `NPM_TOKEN` secret, revoke the token on npm, and set each package's publishing access to
require two-factor authentication and disallow tokens.

## Later releases (from GitHub)

1. Set the same `version` in `packages/{core,react,vue,angular}/package.json`, add its section to `CHANGELOG.md`, and
   merge to `main`.
2. On an up-to-date `main`, tag and push, for example `git tag v1.0.1` and `git push origin v1.0.1`.
3. Watch the `publish` workflow under the Actions tab. If it fails part way, re-run it.

Anyone who can push a `v*` tag can publish, so keep write access to the repository limited.

Do not run `npm publish`: it would upload `workspace:` dependency versions that nobody can install. A check in each
package stops it.
