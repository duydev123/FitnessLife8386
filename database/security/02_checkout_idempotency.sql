-- ============================================================================
-- FitnessLife8386 — Step 13: Persistent Online Checkout Idempotency
-- File: database/step13_checkout_idempotency.sql
-- Target: PostgreSQL 16 (Additive & idempotent migration)
-- ============================================================================

SET client_encoding = 'UTF8';

BEGIN;

CREATE TABLE IF NOT EXISTS public.CHECKOUT_IDEMPOTENCY (
    MaHoiVien          VARCHAR(15)  NOT NULL
                       REFERENCES public.HOI_VIEN(MaHoiVien) ON UPDATE CASCADE ON DELETE CASCADE,
    IdempotencyKey     VARCHAR(100) NOT NULL,
    PayloadFingerprint VARCHAR(64)  NOT NULL,
    MaHoaDon           VARCHAR(20)  NOT NULL
                       REFERENCES public.HOA_DON(MaHoaDon) ON UPDATE CASCADE ON DELETE CASCADE,
    ExpiresAt          TIMESTAMP    NOT NULL DEFAULT (LOCALTIMESTAMP + INTERVAL '24 hours'),
    CreatedAt          TIMESTAMP    NOT NULL DEFAULT LOCALTIMESTAMP,
    PRIMARY KEY (MaHoiVien, IdempotencyKey)
);

CREATE INDEX IF NOT EXISTS idx_checkout_idempotency_expires
    ON public.CHECKOUT_IDEMPOTENCY (ExpiresAt);

REVOKE ALL ON TABLE public.CHECKOUT_IDEMPOTENCY FROM PUBLIC;
GRANT SELECT, INSERT, DELETE ON TABLE public.CHECKOUT_IDEMPOTENCY TO fitnesslife_app;

COMMIT;

