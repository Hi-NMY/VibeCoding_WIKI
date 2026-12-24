# Tasks

## 1. Planning Gate And Baseline

- [x] 1.1 Confirm the task worktree is a newly created Orca child worktree for this task, fast-forward `Hi-NMY/mens-formalwear-store-migrate` to the latest available `prd`, verify clean status, and record that `main` stays untouched; stop on an unsafe overlap or project conflict.
- [x] 1.2 Before any implementation edit, complete `proposal.md`, delta specs, `design.md`, and unchecked `tasks.md` in the worktree's `openspec/`, run `openspec validate migrate-mens-formalwear-store --strict` and `openspec status --change migrate-mens-formalwear-store`, and confirm all required artifacts pass.
- [x] 1.3 Record the audited source fields and counts (END/READY, project name/identifier, roles/platform, theme, routes/views/APIs, data model, images/uploads, external dependencies, and source DB snapshot counts) in the design/evidence without starting or modifying the source project or retaining old unverified conclusions.
- [x] 1.4 If implementation reveals a source-versus-Wiki contract mismatch, record the evidence, update proposal/specs/design/tasks before continuing, re-run strict validation, and verify no requirement is silently narrowed or deferred.

## 2. Central Project Record And Real Cover

- [x] 2.1 Add the `mens-formalwear` business subcategory and the source-grounded `mens-formalwear-store` manifest record in `apps/portfolio/src/data/projects.js` with exact title, slug, summary, cardSummary, updatedAt, frameworks, features, presence, single business category/subcategory, theme, preview entry paths, and reset support; verify config/catalog/filter tests.
- [x] 2.2 Generate `apps/portfolio/public/assets/images/projects/mens-formalwear-store.png` from a real running front page at `2560×1440` (no generated placeholder or fabricated mockup) and verify the catalog/detail image loads at its exact path and reflects the source homepage.
- [x] 2.3 Update existing multi-project config/manifest/router/preview tests to assert the exact published project set including `mens-formalwear-store` without weakening existing pet-toy/furniture/path/safety assertions; verify `tests/portfolio-project-config.test.js`, `tests/manifest-validation.test.js`, `tests/portfolio-filter-options.test.js`, `tests/router.test.js`, and `tests/preview-host.test.js`.

## 3. Independent Applications And Static Shell

- [x] 3.1 Copy only the audited `mens-formalwear-store-front` and `mens-formalwear-store-admin` source application files into `demos/mens-formalwear-store/{front,admin}`, excluding source lockfiles, node_modules, dist, cache, QA, editor, and report artifacts; verify the target file list and hash-check that the read-only source tree is unchanged before/after.
- [x] 3.2 Add the two npm workspace manifests with project-specific package names and dependencies consistent with the root lockfile, update `package-lock.json`, and verify each workspace builds independently with `npm run build --workspace <name>`.
- [x] 3.3 Configure each Vite app with base `/demos/mens-formalwear-store/{front|admin}/`, source-appropriate Vue/Tailwind or Element Plus plugins, no live backend proxy or localhost static network references, and verify the built HTML/assets resolve only under the project's namespace.
- [x] 3.4 Convert both Vue routers to hash history, replace hard `window.location` auth redirections with hash-safe router navigation and same-app redirect validation, mount after `router.isReady()`, install the mock runtime before route guards, and announce preview readiness with `projectSlug: 'mens-formalwear-store'` and the exact side; verify router/auth/preview-ready checks.
- [x] 3.5 Adapt both Axios clients to `adapter: 'fetch'` with `/api`, namespace token/session storage keys for project and side, preserve source response-envelope and FormData behavior, and verify 200/401/403/404/409 contract tests plus no unscoped auth key reads/writes.
- [x] 3.6 Localize all real source images into each app (bundled src/assets plus required real uploads), rewrite seed/path references away from `/profile` to local side-owned paths, and verify no source backend or external image URL remains in built assets.

## 4. Front Mock Seed And Handlers

- [x] 4.1 Build `demos/mens-formalwear-store/front/src/mock/data.js` as an independent front seed from audited source facts (catalog/SKU/size tables/content/coupons/customer/address/preferences/favorites/cart/orders/logistics/aftersales/reviews/dictionaries/visits), rewrite image URLs locally, and verify deterministic IDs, string IDs/amounts, and no mutation of admin seed.
- [x] 4.2 Implement shared mock helpers and front handlers for `/api/customer/auth/**`, `/api/customer/account/**`, `/api/customer/files`, dictionaries, captcha/SMS, login/register/reset/renew/logout, profile/avatar, addresses, preferences, and favorites; verify validation errors, scoped customer data, auth failures and isolated storage.
- [x] 4.3 Implement front catalog/content handlers for products list/filters/byIds/detail/similar, scenes/outfits/home/announcements/read state, public coupons/claim, reviews list/create, and safe size guidance data; verify search/filter/sort/pagination, sellable-only behavior, outfit snapshots/current state, not-auto-selecting size rule, and error cases.
- [x] 4.4 Implement front shopping handlers for cart CRUD/select/length stock rules, checkout preview (address/coupons/gift/hide-price), idempotent order creation, simulated payment success/fail/retry, cancel, orders list/detail, logistics/confirm-receipt, and coupon/inventory state transitions; verify end-to-end mock contract tests including 409/idempotency and reset.
- [x] 4.5 Implement front aftersale and review handlers (apply/cancel/shipment/exchange receipt, eligibility/quantity/target-SKU checks, status/timeline/refund/exchange state, image upload simulation, review creation/pictures/structured wearing feedback); verify both legal and illegal transitions plus customer/admin-scoped visibility.
- [x] 4.6 Wire `front/src/mock/index.js` with `installMockRuntime`, sessionStorage persistence, `installPreviewResetBridge`, exact-scoped `clearFrontPreviewSession` (Pinia auth/cart + front token/session keys only), and reset reload/ack behavior; verify front storage/reset tests with decoys and failure cases.

## 5. Admin Mock Seed And Handlers

- [x] 5.1 Build `demos/mens-formalwear-store/admin/src/mock/data.js` as an independent admin seed (admins/roles/pages/role permissions, catalog/SKU/inventory, orders/payments/logistics, aftersales/refunds/reviews, coupons/content/customers/dictionaries/analytics data) with its own storage key and account credentials; verify object independence from front seed.
- [x] 5.2 Implement admin auth/account/system handlers for captcha/login/renew/logout, admin user CRUD/password reset/status, role CRUD/status/page list/permissions, and super-admin page/role access; verify 401/403/409 behavior, super-only guards and session renewal.
- [x] 5.3 Implement admin catalog handlers for products list/detail/save/status/batch prices/stocks and SKU batch operations, colors/sizes/skus/measure items, dictionaries save/status/delete, inventory list/adjust/logs, and local admin file upload; verify source validation, stock floor/ledger immutability, relation guards and seller/public visibility effects.
- [x] 5.4 Implement admin order/aftersale/customer handlers for orders query/detail/ship/logistics advance/tracking correction, aftersales query/detail/audit/receive/refund/exchange shipment/internal note, and customers query/detail/edit/status; verify legal transitions, refund/stock/order/coupon consistency, customer ownership/status rules.
- [x] 5.5 Implement admin marketing/content/review/analytics handlers for coupons templates/status/issue/userCoupons, content home/scene/outfit/announcement query/save/status, reviews query/reply, workbench/dashboard; verify publish-version, validity/rule locks, review reply uniqueness, date-range metrics and no historical payment rewrite on refund.
- [x] 5.6 Wire `admin/src/mock/index.js` with `installMockRuntime`, sessionStorage persistence, `installPreviewResetBridge`, exact-scoped `clearAdminPreviewSession` (Pinia auth + admin token/session keys only), and reset reload/ack behavior; verify admin storage/reset tests with front/portfolio decoys and failure cases.

## 6. Source-Faithful UI Integration

- [x] 6.1 Remove or replace source popup/new-tab/non-iframe navigation and hard live-backend assumptions in both demo apps while preserving source routes/components/layout/style; verify source-boundary scan and browser popup checks.
- [x] 6.2 Verify every source page (front 28 views / admin 20 views) renders against mock data through its real route, with loading/empty/unavailable/error states, image fallback/loading states where source provides them, and no `/profile` or external API requests; record any page that cannot be fully migrated with an honest limitation.
- [x] 6.3 Verify source visual fidelity and retained interactions (front home/GSAP, product filters/drawer, size assistant, favorites, account, admin shell/menus/dialogs/drawers/tables) at desktop and mobile, fix real layout/overflow/accessibility issues without redesigning the project.

## 7. Preview, Storage, And Reset Contract

- [x] 7.1 Add `tests/mens-formalwear-store-preview-source.test.js` covering bases, hash routing, mock installation, readiness arguments, no popup/new-window patterns, no live backend/proxy, local image paths and source boundaries; verify it passes.
- [x] 7.2 Add `tests/mens-formalwear-store-auth-scope.test.js` and extend reset tests to prove front/admin keys are project-and-side scoped, opposite-side/other-project/portfolio decoys survive, no storage `.clear()` is called, reset restores seed before clearing auth/in-memory state, sends acknowledgement only after both, and reloads only on success.
- [x] 7.3 Verify existing preview host/sandbox behavior remains unchanged (`allow-popups` not added), preview canvas uses `2560×1440` logical size, stage-only fullscreen target, Escape/exit/reset controls and hash reload behavior for the new project.

## 8. Development And Static Delivery

- [x] 8.1 Verify root `npm run dev` / dev-workspace preparation builds mock runtime plus `mens-formalwear-store` front/admin (and existing published demos) and serves each at exact `/demos/mens-formalwear-store/{front|admin}/`; test missing artifact 503 and traversal rejection without project-specific branches.
- [x] 8.2 Verify root `npm run build` collects `.demos` outputs and produces `dist/demos/mens-formalwear-store/{front,admin}/index.html` with correct bases/assets exactly once, without breaking `pet-toy-store` or `furniture-home-store`; test collection/static-server behavior.
- [x] 8.3 Update/create dev and static Playwright specs/helpers for `mens-formalwear-store` and run both at `2560×1440` and `390×844`: portfolio catalog/detail/real cover, entry into both iframes, load/ready/navigation/key mock flows, image/404/console/page/popup/external/network checks, geometry/scale/fullscreen, overflow, and reset/re-login seed checks.
- [x] 8.4 Run the real dev-mode and static-mode browser matrices from a freshly started controlled server after final code changes; capture evidence under `.oil-ui/` and record exact commands/results.

## 9. Visual, UX, And Motion Evidence

- [x] 9.1 Use `oil-ui` real-browser screenshots to inspect representative pages (front home/product/detail/checkout/order/admin dashboard/list/detail) at `2560×1440` and `390×844`; verify text containment, visual hierarchy, no obvious regressions, and record screenshots in `.oil-ui/`.
- [x] 9.2 Use `oil-motion-effect` (`motion_check.mjs --audit` and 10× slow frame capture) on real home route transitions/reveals, product filter/drawer, auth/toast, admin dialogs/drawers and `prefers-reduced-motion` at desktop/mobile; require hard errors = 0, fix real issues, inspect actual PNG frames for seams/stretch/flash/replay/focus/scroll issues, and store reports/frames in `.oil-ui/`.
- [x] 9.3 Re-run screenshot/frame inspection after fixes and verify no generated QA evidence is staged or committed; record residual warnings/limitations honestly.

## 10. Full Gates And Review

- [x] 10.1 Run focused `mens-formalwear-store` unit/contract/auth/reset/source/preview tests plus affected manifest/build/dev/router/portfolio tests; resolve all failures and record counts/results.
- [x] 10.2 Run complete `npm test` from root after targeted suites pass; verify unit + all browser matrices pass and record results.
- [x] 10.3 Run complete `npm run build` from root and verify `dist` contents/base/assets/real cover and Cloudflare `npm run build`/`dist` contract.
- [x] 10.4 Run `openspec validate migrate-mens-formalwear-store --strict`, inspect `openspec status --change migrate-mens-formalwear-store`, confirm every task checkbox is checked only after its verification, and keep change unarchived.
- [x] 10.5 Run `git diff --check`, review full staged/unstaged diff and file list for scope, secrets, generated evidence, external URLs, source modifications, unrelated edits, deleted files, and confirm `pet-toy-store`/`furniture-home-store` are untouched except necessary shared project-list/manifest additions.

## 11. Commit, Release, And Retention

- [x] 11.1 After all gates and final diff review pass, create one focused release commit containing only `mens-formalwear-store` migration, tests, manifest/cover, and required lock updates; verify commit excludes `openspec/`, `.oil-ui/`, `node_modules`, `dist`, and source-project artifacts.
- [x] 11.2 Push the release commit to `Hi-NMY/mens-formalwear-store-migrate` without force; merge/push to `test` via non-force merge; inspect/resolve any conflicts and rerun affected checks if code changes.
- [x] 11.3 Promote the validated same content to `prd` via non-force merge/push without touching `main`; verify local and remote `test`/`prd` SHAs, identical release tree, unchanged `main` SHA, and clean worktree.
- [x] 11.4 Report source fields, OpenSpec change/status/validation, migrated features/mock handlers/assets, manifest changes, test/build/diff/browser/motion evidence paths and limitations, release SHA/SHA checks, and keep `migrate-mens-formalwear-store` active/unarchived.

## Workflow follow-up

- Archive `migrate-mens-formalwear-store` only if the coordinator/owner later gives a separate explicit archival request after final verification; do not archive it as part of this migration.
