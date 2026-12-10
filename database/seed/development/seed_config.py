"""Configuration, deterministic RNG, and Node-compatible scrypt helpers for development seed."""
from __future__ import annotations

import argparse
import hashlib
import os
import secrets
from dataclasses import dataclass

RANDOM_SEED = 8386
TIMEZONE = "Asia/Ho_Chi_Minh"


@dataclass(frozen=True)
class DbConfig:
    host: str
    port: int
    dbname: str
    user: str
    password: str


def load_db_config(argv: list[str] | None = None) -> tuple[DbConfig, argparse.Namespace]:
    parser = argparse.ArgumentParser(description="FitnessLife8386 Development Seed Runner")
    parser.add_argument("--host", default=os.environ.get("PGHOST", "127.0.0.1"))
    parser.add_argument("--port", type=int, default=int(os.environ.get("PGPORT", "5434")))
    parser.add_argument("--dbname", default=os.environ.get("PGDATABASE", "fitnesslife_dev"))
    parser.add_argument("--user", default=os.environ.get("PGUSER", "fitnesslife"))
    parser.add_argument("--password", default=os.environ.get("PGPASSWORD", ""))
    parser.add_argument("--verify", action="store_true", help="Run verify_seed.sql checks after seeding")
    args = parser.parse_args(argv)

    return (
        DbConfig(
            host=args.host,
            port=args.port,
            dbname=args.dbname,
            user=args.user,
            password=args.password,
        ),
        args,
    )


def hash_password_scrypt(plain: str) -> str:
    """Match server/src/utils/password.ts (`scrypt$<32-hex-salt>$<128-hex-key>`)."""
    salt = secrets.token_hex(16)
    derived = hashlib.scrypt(
        plain.encode("utf-8"),
        salt=salt.encode("utf-8"),
        n=16384,
        r=8,
        p=1,
        dklen=64,
    ).hex()
    return f"scrypt${salt}${derived}"


def sha256_hex(raw: str) -> str:
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def get_dev_seed_password() -> str:
    pw = os.environ.get("DEV_SEED_PASSWORD", "").strip()
    if not pw:
        raise RuntimeError(
            "DEV_SEED_PASSWORD environment variable must be set before running seed_dev.py"
        )
    return pw

