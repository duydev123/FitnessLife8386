# 22 — Persistent PostgreSQL Checkout Idempotency Report (TASK 1 / F-INT-12)

**Branch:** `integration/final-system-review` (baseline `4faa7c3`)  
**Status:** **RESOLVED & VERIFIED**

## 1. Problem Addressed
Previously, checkout idempotency relied on an in-memory `Map` (`checkoutIdempotencyCache`) with a 120-second TTL in `server/src/modules/member-portal/member-portal.service.ts`. Process restarts or multi-instance deployments lost idempotency state.

## 2. Database Design (`database/step13_checkout_idempotency.sql`)
- Table: `public.CHECKOUT_IDEMPOTENCY`
  - `MaHoiVien VARCHAR(15) NOT NULL REFERENCES public.HOI_VIEN(MaHoiVien) ON DELETE CASCADE`
  - `IdempotencyKey VARCHAR(80) NOT NULL`
  - `PayloadFingerprint VARCHAR(64) NOT NULL` (SHA-256 hex digest)
  - `MaHoaDon VARCHAR(20) NOT NULL REFERENCES public.HOA_DON(MaHoaDon) ON DELETE CASCADE`
  - `CreatedAt TIMESTAMP NOT NULL DEFAULT LOCALTIMESTAMP`
  - `ExpiresAt TIMESTAMP NOT NULL DEFAULT (LOCALTIMESTAMP + INTERVAL '24 hours')`
  - Composite Primary Key: `CONSTRAINT pk_checkout_idempotency PRIMARY KEY (MaHoiVien, IdempotencyKey)`
  - Index: `idx_checkout_idempotency_expires ON public.CHECKOUT_IDEMPOTENCY (ExpiresAt)`
- Least-Privilege Grants:
  - `REVOKE ALL ON TABLE public.CHECKOUT_IDEMPOTENCY FROM PUBLIC;`
  - `GRANT SELECT, INSERT, DELETE ON TABLE public.CHECKOUT_IDEMPOTENCY TO fitnesslife_app;`
- Canonical Install Integration:
  - Registered as `[16/16]` in `database/install.sql` and verified idempotent on `fitnesslife_final_audit` (clean install) and `fitnesslife_dev`.

## 3. Transactional Backend Implementation
- `server/src/modules/member-portal/member-portal.service.ts`: Removed in-memory `checkoutIdempotencyCache` completely; `checkout()` passes `idempotencyKey` and `paymentMode: getPaymentMode()` to `memberPortalRepository.createOnlineInvoice`.
- `server/src/modules/member-portal/member-portal.repository.ts`:
  - Computes deterministic SHA-256 `fingerprint` over `{ branchId, paymentMethod, serviceItems (sorted by maGoi), productItems (sorted by maSanPham) }`.
  - Acquires `pg_advisory_xact_lock(hashtext($1))` on `${memberId}:${trimmedKey}` inside `withTransaction`.
  - Prunes expired rows (`ExpiresAt <= LOCALTIMESTAMP`) for that `(MaHoiVien, IdempotencyKey)`.
  - On existing key match:
    - Different `PayloadFingerprint` -> throws `AppError(409, 'IDEMPOTENCY_CONFLICT', ...)`.
    - Matching `PayloadFingerprint` -> replays existing invoice receipt including `paymentMode` without creating duplicate `HOA_DON`, deducting `TON_KHO`, or awarding duplicate loyalty points.
  - On new key -> creates invoice, line items, and inserts `CHECKOUT_IDEMPOTENCY` in the same database transaction; rolls back cleanly on any failure (e.g., insufficient stock).

## 4. Test Evidence
- `server/tests/integration_remediation.test.ts` (`TASK 1 (F-INT-12)`): **PASS** (138.20 ms) — verified retry, concurrent requests with same key, payload conflict (`409`), multi-member isolation with same key, and transaction rollback.
- Live E2E Acceptance (`Flow 1` against `127.0.0.1:4000` + `fitnesslife_dev`): **PASS** — `checkout` -> `CHECKOUT_IDEMPOTENCY` row verified -> replay returned identical `maHoaDon` -> altered `paymentMethod` returned `409` -> `payment-callback` PAID -> `POST /invoices/:id/cancel` atomically reverted `TongChiTieuNam`.

