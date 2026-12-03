import csv
import json
from pathlib import Path
import psycopg2

ROOT_DIR = Path(__file__).resolve().parent.parent
STORAGE_DIR = ROOT_DIR / "results" / "storage"

STATES = [
    ("S0_baseline", "fitnesslife_hoang_s0"),
    ("S1_index", "fitnesslife_hoang_s1"),
    ("S2_partition", "fitnesslife_hoang_s2"),
    ("S3_summary", "fitnesslife_hoang_s3"),
]


def measure_db_storage(dbname: str, host="127.0.0.1", port=54399, user="postgres"):
    conn = psycopg2.connect(host=host, port=port, dbname=dbname, user=user)
    cur = conn.cursor()

    # Check if check_in is partitioned
    cur.execute("""
        SELECT c.relkind
        FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public' AND c.relname = 'check_in';
    """)
    ci_kind = cur.fetchone()[0]

    if ci_kind == "p":
        cur.execute("""
            SELECT
                COALESCE(SUM(pg_table_size(i.inhrelid)), 0) AS tbl_bytes,
                COALESCE(SUM(pg_indexes_size(i.inhrelid)), 0) AS idx_bytes,
                COALESCE(SUM(pg_total_relation_size(i.inhrelid)), 0) AS total_bytes
            FROM pg_inherits i
            JOIN pg_class p ON p.oid = i.inhparent
            WHERE p.relname = 'check_in';
        """)
    else:
        cur.execute("""
            SELECT
                pg_table_size('check_in'),
                pg_indexes_size('check_in'),
                pg_total_relation_size('check_in');
        """)
    ci_tbl, ci_idx, ci_tot = [int(x) for x in cur.fetchone()]

    def rel_sizes(relname):
        cur.execute("""
            SELECT
                pg_table_size(c.oid),
                pg_indexes_size(c.oid),
                pg_total_relation_size(c.oid)
            FROM pg_class c
            JOIN pg_namespace n ON n.oid = c.relnamespace
            WHERE n.nspname = 'public' AND c.relname = %s;
        """, (relname.lower(),))
        row = cur.fetchone()
        return tuple(int(x) for x in row) if row else (0, 0, 0)

    dkg_tbl, dkg_idx, dkg_tot = rel_sizes("dang_ky_goi")
    hd_tbl, hd_idx, hd_tot = rel_sizes("hoa_don")
    gid_tbl, gid_idx, gid_tot = rel_sizes("check_in_global_id")
    mv1_tbl, mv1_idx, mv1_tot = rel_sizes("mv_thong_ke_checkin_thang")
    mv2_tbl, mv2_idx, mv2_tot = rel_sizes("mv_doanh_thu_thang_chinhanh")

    cur.execute("SELECT pg_database_size(%s);", (dbname,))
    db_bytes = int(cur.fetchone()[0])

    conn.close()
    return {
        "check_in_table_mb": round(ci_tbl / (1024 * 1024), 3),
        "check_in_index_mb": round(ci_idx / (1024 * 1024), 3),
        "check_in_total_mb": round(ci_tot / (1024 * 1024), 3),
        "check_in_global_id_mb": round(gid_tot / (1024 * 1024), 3),
        "dang_ky_goi_total_mb": round(dkg_tot / (1024 * 1024), 3),
        "hoa_don_total_mb": round(hd_tot / (1024 * 1024), 3),
        "mv_total_mb": round((mv1_tot + mv2_tot) / (1024 * 1024), 3),
        "db_total_mb": round(db_bytes / (1024 * 1024), 3),
    }


def main():
    STORAGE_DIR.mkdir(parents=True, exist_ok=True)
    rows = []
    for state, dbname in STATES:
        m = measure_db_storage(dbname)
        m["state"] = state
        rows.append(m)
        print(f"[{state}] DB={m['db_total_mb']} MB | CHECK_IN={m['check_in_total_mb']} MB (tbl={m['check_in_table_mb']}, idx={m['check_in_index_mb']}) | MV={m['mv_total_mb']} MB")

    (STORAGE_DIR / "storage_summary.json").write_text(json.dumps(rows, indent=2), encoding="utf-8")
    with (STORAGE_DIR / "storage_summary.csv").open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        writer.writeheader()
        writer.writerows(rows)


if __name__ == "__main__":
    main()

