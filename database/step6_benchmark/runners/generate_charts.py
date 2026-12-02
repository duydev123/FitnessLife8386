import csv
import json
from pathlib import Path
import matplotlib.pyplot as plt
import numpy as np

ROOT_DIR = Path(__file__).resolve().parent.parent
RESULTS_DIR = ROOT_DIR / "results"
CHARTS_DIR = ROOT_DIR / "charts"

plt.rcParams["font.sans-serif"] = ["DejaVu Sans"]
plt.rcParams["axes.edgecolor"] = "#cccccc"
plt.rcParams["axes.linewidth"] = 0.8


def load_benchmark_csv():
    rows = []
    with (RESULTS_DIR / "benchmark_summary.csv").open("r", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            r["exec_time_median_ms"] = float(r["exec_time_median_ms"])
            r["shared_hit_blocks"] = int(r["shared_hit_blocks"])
            r["shared_read_blocks"] = int(r["shared_read_blocks"])
            rows.append(r)
    return rows


def chart_exec_time(rows):
    qids = sorted({r["query_id"] for r in rows})
    states = ["S0_baseline", "S1_index", "S2_partition", "S3_summary"]
    labels = ["S0 Baseline", "S1 Index", "S2 Partition", "S3 Summary/MV"]
    colors = ["#d9534f", "#f0ad4e", "#5bc0de", "#5cb85c"]

    lookup = {(r["state"], r["query_id"]): r["exec_time_median_ms"] for r in rows}

    x = np.arange(len(qids))
    w = 0.2
    fig, ax = plt.subplots(figsize=(12, 5.5))
    for i, (st, lbl, col) in enumerate(zip(states, labels, colors)):
        vals = [max(lookup.get((st, q), 0.001), 0.001) for q in qids]
        ax.bar(x + (i - 1.5) * w, vals, width=w, label=lbl, color=col)

    ax.set_yscale("log")
    ax.set_xticks(x)
    ax.set_xticklabels(qids, fontsize=10, fontweight="bold")
    ax.set_ylabel("Median Execution Time (ms) - Log Scale")
    ax.set_title("Execution Time Comparison: S0 vs S1 vs S2 vs S3 (Log Scale)", fontsize=13, fontweight="bold")
    ax.legend()
    ax.grid(axis="y", linestyle="--", alpha=0.4)
    fig.tight_layout()
    fig.savefig(CHARTS_DIR / "01_execution_time_s0_s3.png", dpi=180)
    plt.close(fig)


def chart_improvement(rows):
    qids = sorted({r["query_id"] for r in rows})
    lookup = {(r["state"], r["query_id"]): r["exec_time_median_ms"] for r in rows}
    imps = []
    for q in qids:
        b = lookup[("S0_baseline", q)]
        a = lookup[("S3_summary", q)]
        imps.append(((b - a) / b) * 100.0 if b > 0 else 0.0)

    fig, ax = plt.subplots(figsize=(10, 4.8))
    bars = ax.bar(qids, imps, color="#2e86de")
    for bar, v in zip(bars, imps):
        ax.text(bar.get_x() + bar.get_width() / 2, v + 1.2, f"{v:.1f}%", ha="center", va="bottom", fontsize=9)
    ax.set_ylim(0, 112)
    ax.set_ylabel("Improvement (%)")
    ax.set_title("Query Execution Time Improvement (S0 Baseline vs S3 Final)", fontsize=13, fontweight="bold")
    ax.grid(axis="y", linestyle="--", alpha=0.4)
    fig.tight_layout()
    fig.savefig(CHARTS_DIR / "02_improvement_pct.png", dpi=180)
    plt.close(fig)


def chart_buffers(rows):
    qids = sorted({r["query_id"] for r in rows})
    lookup = {(r["state"], r["query_id"]): r["shared_hit_blocks"] + r["shared_read_blocks"] for r in rows}
    s0 = [max(lookup[("S0_baseline", q)], 1) for q in qids]
    s3 = [max(lookup[("S3_summary", q)], 1) for q in qids]

    x = np.arange(len(qids))
    w = 0.35
    fig, ax = plt.subplots(figsize=(10, 5))
    ax.bar(x - w / 2, s0, width=w, label="S0 Baseline", color="#e74c3c")
    ax.bar(x + w / 2, s3, width=w, label="S3 Final", color="#27ae60")
    ax.set_yscale("log")
    ax.set_xticks(x)
    ax.set_xticklabels(qids, fontweight="bold")
    ax.set_ylabel("Total Buffer Accesses (Hit + Read Blocks) - Log Scale")
    ax.set_title("Buffer Accesses: S0 Baseline vs S3 Final (Log Scale)", fontsize=13, fontweight="bold")
    ax.legend()
    ax.grid(axis="y", linestyle="--", alpha=0.4)
    fig.tight_layout()
    fig.savefig(CHARTS_DIR / "03_buffer_accesses.png", dpi=180)
    plt.close(fig)


def chart_storage():
    data = json.loads((RESULTS_DIR / "storage" / "storage_summary.json").read_text(encoding="utf-8"))
    labels = [d["state"] for d in data]
    db_mb = [d["db_total_mb"] for d in data]
    ci_mb = [d["check_in_total_mb"] for d in data]

    x = np.arange(len(labels))
    w = 0.35
    fig, ax = plt.subplots(figsize=(9, 4.8))
    b1 = ax.bar(x - w / 2, db_mb, width=w, label="Total Database (MB)", color="#34495e")
    b2 = ax.bar(x + w / 2, ci_mb, width=w, label="CHECK_IN Total (MB)", color="#3498db")
    for b in list(b1) + list(b2):
        ax.text(b.get_x() + b.get_width() / 2, b.get_height() + 2, f"{b.get_height():.1f}", ha="center", fontsize=8.5)
    ax.set_xticks(x)
    ax.set_xticklabels(labels)
    ax.set_ylabel("Size (MB)")
    ax.set_title("Storage Overhead Across Optimization States (MB)", fontsize=13, fontweight="bold")
    ax.legend()
    ax.grid(axis="y", linestyle="--", alpha=0.4)
    fig.tight_layout()
    fig.savefig(CHARTS_DIR / "04_storage_overhead.png", dpi=180)
    plt.close(fig)


def chart_write_overhead():
    data = json.loads((RESULTS_DIR / "write_performance" / "write_summary.json").read_text(encoding="utf-8"))
    states = ["S0_baseline", "S1_index", "S2_partition", "S3_summary"]
    ci_vals = [next(d["median_ms"] for d in data if d["state"] == s and "CHECK_IN" in d["operation"]) for s in states]
    hd_vals = [next(d["median_ms"] for d in data if d["state"] == s and "HOA_DON" in d["operation"]) for s in states]

    x = np.arange(len(states))
    w = 0.35
    fig, ax = plt.subplots(figsize=(9, 4.8))
    ax.bar(x - w / 2, ci_vals, width=w, label="INSERT CHECK_IN (ms)", color="#1abc9c")
    ax.bar(x + w / 2, hd_vals, width=w, label="INSERT+PAY HOA_DON (ms)", color="#9b59b6")
    ax.set_xticks(x)
    ax.set_xticklabels(states)
    ax.set_ylabel("Median Latency (ms)")
    ax.set_title("Write Performance Overhead Across States", fontsize=13, fontweight="bold")
    ax.legend()
    ax.grid(axis="y", linestyle="--", alpha=0.4)
    fig.tight_layout()
    fig.savefig(CHARTS_DIR / "05_write_performance.png", dpi=180)
    plt.close(fig)


def chart_concurrency():
    data = json.loads((RESULTS_DIR / "concurrency" / "concurrency_summary.json").read_text(encoding="utf-8"))
    s0 = [d for d in data if d["state"] == "S0_baseline"]
    s2 = [d for d in data if d["state"] == "S2_partition"]
    clients = [d["clients"] for d in s0]

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(12, 4.8))
    ax1.plot(clients, [d["tps"] for d in s0], marker="o", label="S0 Baseline", color="#e74c3c", linewidth=2)
    ax1.plot(clients, [d["tps"] for d in s2], marker="s", label="S2 Optimized", color="#27ae60", linewidth=2)
    ax1.set_xlabel("Concurrent Clients")
    ax1.set_ylabel("Throughput (TPS)")
    ax1.set_title("Check-in Throughput (TPS)", fontweight="bold")
    ax1.legend()
    ax1.grid(True, linestyle="--", alpha=0.4)

    ax2.plot(clients, [d["p95_ms"] for d in s0], marker="o", label="S0 p95 (ms)", color="#e74c3c", linewidth=2)
    ax2.plot(clients, [d["p95_ms"] for d in s2], marker="s", label="S2 p95 (ms)", color="#27ae60", linewidth=2)
    ax2.axhline(50, color="#333333", linestyle=":", label="Target < 50 ms")
    ax2.set_xlabel("Concurrent Clients")
    ax2.set_ylabel("p95 Latency (ms)")
    ax2.set_title("Check-in p95 Latency vs Concurrency", fontweight="bold")
    ax2.legend()
    ax2.grid(True, linestyle="--", alpha=0.4)

    fig.tight_layout()
    fig.savefig(CHARTS_DIR / "06_concurrency_tps_latency.png", dpi=180)
    plt.close(fig)


def main():
    CHARTS_DIR.mkdir(parents=True, exist_ok=True)
    rows = load_benchmark_csv()
    chart_exec_time(rows)
    chart_improvement(rows)
    chart_buffers(rows)
    chart_storage()
    chart_write_overhead()
    chart_concurrency()
    print("Generated 6 charts in", CHARTS_DIR)


if __name__ == "__main__":
    main()

