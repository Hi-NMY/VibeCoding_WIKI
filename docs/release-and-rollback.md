# Release And Rollback

## Branch Responsibilities

- `main` is the untouched initial baseline and receives no delivery merges.
- `prd` is the production branch and is configured as Cloudflare's production branch.
- `test` is the preview branch and deploys a non-production Cloudflare preview.
- Every change branch starts from the current `prd` branch.

The repository currently has the same initial commit on `main`, `prd`, and `test`.
The portfolio change is developed on `change/portfolio-foundation`.

## Preview And Promotion

1. Merge the completed change branch into `test` without changing its commits.
2. Let Cloudflare create or update the preview deployment for `test`.
3. Run `npm ci`, `npm run build:all`, `npm test`, and
   `openspec validate portfolio-foundation --strict`.
4. Confirm direct navigation to `/projects` and `/projects/<slug>` plus the
   unavailable preview state on the `test` deployment.
5. Promote the same validated change into `prd`.
6. Cloudflare deploys `prd` to production using `wrangler.jsonc`.

`wrangler.jsonc` names the Worker `vibecoding-wiki`, reads `./dist`, and enables
SPA navigation fallback. `prd` must remain selected as the production branch in
the Cloudflare Git integration; branch selection is account configuration and
is not stored in `wrangler.jsonc`.

## Rollback

Use the previous successful production deployment when production behavior must
be restored immediately:

1. Open the `vibecoding-wiki` Worker in Cloudflare.
2. Open Deployments or Version History.
3. Select the last deployment created from `prd` before the current release.
4. Roll back to that deployment and verify `/projects` and an unavailable
   preview route.

To make the same rollback durable in Git, revert the release commit on `prd`
through a reviewed pull request, rerun the preview checks on `test`, then merge
the revert to `prd`. Do not reset or force-push `prd`.
