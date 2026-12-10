#!/usr/bin/env python3
"""Main Development Seed Runner for FitnessLife8386."""
from __future__ import annotations

import random
import sys
from datetime import date, datetime
from pathlib import Path

import psycopg2

from seed_auth import seed_auth_data
from seed_business import seed_business_data
from seed_config import RANDOM_SEED, TIMEZONE, load_db_config


def main() -> int:
    cfg, args = load_db_config()
    rng = random.Random(RANDOM_SEED)

    conn = psycopg2.connect(
        host=cfg.host,
        port=cfg.port,
        dbname=cfg.dbname,
        user=cfg.user,
        password=cfg.password,
    )
    conn.autocommit = False

    try:
        with conn.cursor() as cur:
            cur.execute("SET TIME ZONE %s", (TIMEZONE,))
            cur.execute("SELECT CURRENT_DATE, CURRENT_TIMESTAMP::timestamp")
            today, now = cur.fetchone()
            assert isinstance(today, date) and isinstance(now, datetime)

            seed_business_data(cur, rng, today, now)
            seed_auth_data(cur, now)
        conn.commit()
        print(f"DEVELOPMENT_SEED_OK (db={cfg.dbname}, tz={TIMEZONE})")

        if args.verify:
            verify_sql = Path(__file__).with_name("verify_seed.sql").read_text(encoding="utf-8")
            with conn.cursor() as cur:
                cur.execute(verify_sql)
            conn.commit()
            print("VERIFY_SEED_OK")
        return 0
    except Exception as exc:
        conn.rollback()
        print(f"DEVELOPMENT_SEED_FAILED: {exc}", file=sys.stderr)
        return 1
    finally:
        conn.close()


if __name__ == "__main__":
    raise SystemExit(main())

