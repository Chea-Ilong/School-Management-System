# Ponytail Audit

shrink: Collapse the duplicated role API service DTOs, TTL constants, `ApiResponse`, and `unwrap` helpers into shared frontend API types/helpers. Keep role-specific endpoint methods only. [frontend/src/app/features/admin/services/admin-api.service.ts]
yagni: Delete the backend Zod validation lane and port its 3 schemas to existing `express-validator` rules. Replacement: existing `validators/index.js` plus `validate`. [backend/src/validators/zod.validators.js]
shrink: Replace pure `createCrudModel('table')` model files with a small exported table/model map or inline `createCrudModel` where used. Replacement: the existing `createCrudModel` helper without one-file-per-table wrappers. [backend/src/models]
delete: Remove unused empty admin billing service stubs. Replacement: existing billing services are the only imported implementation. [frontend/src/app/features/admin/services/invoice.service.ts]
delete: Remove unused placeholder page component. Replacement: nothing; no route imports it. [frontend/src/app/shared/components/placeholder-page.component.ts]
shrink: Share the duplicated `HttpParams` builders and response unwrapping in billing invoice/payment services. Replacement: one local helper or route through `ApiService`. [frontend/src/app/features/billing/services/invoice.service.ts]
delete: Remove default "service should be created" specs that only test Angular DI for simple services. Replacement: no test, or one behavior test when service logic exists. [frontend/src/app/features/billing/services/invoice.service.spec.ts]
yagni: Remove duplicate `requireRole('admin')` calls inside routes already guarded by `router.use(requireAuth, requireRole('admin'))`. Replacement: keep the router-level guard. [backend/src/routes/user.routes.js]

net: -700 lines, -1 deps possible.

> Note: this audit predates the feature-module refactor (branch `refactor/feature-modules`), so its paths are the old ones.
