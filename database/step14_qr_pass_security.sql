-- ============================================================================
-- FitnessLife8386 — Step 14: Single-Use Dynamic QR Pass Anti-Replay Table
-- File: database/step14_qr_pass_security.sql
-- Purpose:
--   1. Enforce single-use 5-minute TTL on member check-in/check-out QR passes.
--   2. Prevent replay attacks and concurrent multi-Kiosk double scans atomically.
--   3. Revoke prior unused QR tokens when a member refreshes their QR code.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.QR_PASS_TOKEN (
    Jti VARCHAR(36) PRIMARY KEY,
    MaHoiVien VARCHAR(15) NOT NULL REFERENCES public.HOI_VIEN(MaHoiVien) ON DELETE CASCADE,
    IssuedAt TIMESTAMP NOT NULL DEFAULT LOCALTIMESTAMP,
    ExpiresAt TIMESTAMP NOT NULL,
    UsedAt TIMESTAMP NULL,
    UsedByDevice VARCHAR(50) NULL,
    UsedAction VARCHAR(16) NULL,
    RevokedAt TIMESTAMP NULL,
    CONSTRAINT ck_qr_pass_action CHECK (UsedAction IS NULL OR UsedAction IN ('CHECKIN', 'CHECKOUT'))
);

CREATE INDEX IF NOT EXISTS idx_qr_pass_member_active
    ON public.QR_PASS_TOKEN (MaHoiVien, ExpiresAt)
    WHERE UsedAt IS NULL AND RevokedAt IS NULL;

CREATE INDEX IF NOT EXISTS idx_qr_pass_expires
    ON public.QR_PASS_TOKEN (ExpiresAt);

REVOKE ALL ON TABLE public.QR_PASS_TOKEN FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.QR_PASS_TOKEN TO fitnesslife_app;
