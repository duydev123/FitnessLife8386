"""Idempotent authentication & Kiosk device seeding for FitnessLife8386 development."""
from __future__ import annotations

import os
from datetime import datetime, timedelta

from seed_config import get_dev_seed_password, hash_password_scrypt, sha256_hex


def seed_auth_data(cur, now: datetime) -> None:
    """Seed 5 role demo accounts, unverified/locked test accounts, and 12 Kiosk devices."""
    demo_pw = get_dev_seed_password()
    pw_hash = hash_password_scrypt(demo_pw)

    kiosk_secret = os.environ.get("DEV_KIOSK_SECRET", demo_pw)
    kiosk_hash = hash_password_scrypt(kiosk_secret)

    # 1. Five required role demo accounts + unverified & locked test accounts
    accounts = [
        ("TK_DEMO_MEMBER", "member@example.com", pw_hash, "member", "HV0001", None, True, "Hoạt động"),
        ("TK_DEMO_FRONTDESK", "frontdesk@example.com", pw_hash, "front_desk", None, "NV0001", True, "Hoạt động"),
        ("TK_DEMO_TRAINER", "trainer@example.com", pw_hash, "personal_trainer", None, "NV0002", True, "Hoạt động"),
        ("TK_DEMO_MANAGER", "manager@example.com", pw_hash, "branch_manager", None, "NV0003", True, "Hoạt động"),
        ("TK_DEMO_ADMIN", "admin@example.com", pw_hash, "headquarters", None, "NV0004", True, "Hoạt động"),
        ("TK_DEMO_UNVERIFIED", "unverified@example.com", pw_hash, "member", None, None, False, "Chờ xác thực"),
        ("TK_DEMO_LOCKED", "locked@example.com", pw_hash, "member", "HV0003", None, True, "Tạm khóa"),
    ]

    for tk_id, email, p_hash, role, ma_hv, ma_nv, verified, status in accounts:
        cur.execute(
            """
            INSERT INTO public.TAI_KHOAN (
                MaTaiKhoan, Email, PasswordHash, VaiTro,
                MaHoiVien, MaNhanVien, EmailDaXacThuc, TrangThai
            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            ON CONFLICT (MaTaiKhoan) DO UPDATE SET
                PasswordHash = EXCLUDED.PasswordHash,
                VaiTro = EXCLUDED.VaiTro,
                MaHoiVien = EXCLUDED.MaHoiVien,
                MaNhanVien = EXCLUDED.MaNhanVien,
                EmailDaXacThuc = EXCLUDED.EmailDaXacThuc,
                TrangThai = EXCLUDED.TrangThai
            """,
            (tk_id, email, p_hash, role, ma_hv, ma_nv, verified, status),
        )

    # Verification token for unverified@example.com (for auth testing)
    cur.execute(
        """
        INSERT INTO public.TOKEN_XAC_THUC (MaToken, MaTaiKhoan, LoaiToken, TokenHash, HetHanLuc)
        VALUES ('TOK_DEMO_UNVERIFIED', 'TK_DEMO_UNVERIFIED', 'EMAIL_VERIFY', %s, %s)
        ON CONFLICT (MaToken) DO NOTHING
        """,
        (sha256_hex("dev-unverified-token-sample"), now + timedelta(days=7)),
    )

    # 2. 12 branch-bound Kiosk devices (CN01..CN12)
    for i in range(1, 13):
        branch_id = f"CN{i:02d}"
        device_id = f"KIOSK-{branch_id}-01"
        cur.execute(
            """
            INSERT INTO public.THIET_BI_KIOSK (
                MaThietBi, MaChiNhanh, TenThietBi, CuaKiemSoat, DeviceSecretHash, TrangThai
            ) VALUES (%s, %s, %s, 'Cổng chính', %s, 'Hoạt động')
            ON CONFLICT (MaThietBi) DO UPDATE SET
                DeviceSecretHash = EXCLUDED.DeviceSecretHash,
                TrangThai = 'Hoạt động'
            """,
            (device_id, branch_id, f"Kiosk Cổng Chính {branch_id}", kiosk_hash),
        )

