# Seed Data Integrity Report (After Fix)

**Branch:** `fix/database-integration`  
**Script:** `database/step4_seed_data.py`  
**Seed:** `Faker.seed(42)` / `random.seed(42)`

---

## 1. Dual-Timezone Execution Verification
| Environment | Database | Total Rows | Result |
|---|---|---|---|
| **UTC** (default Docker `postgres:16`) | `fitnesslife_fix_utc` | `779,521` | **PASS** |
| **`Asia/Ho_Chi_Minh`** (`UTC+7`) | `fitnesslife_fix_vn` | `779,509` | **PASS** |

---

## 2. Post-Fix Integrity Metrics
| Criterion | `fitnesslife_fix_utc` (UTC) | `fitnesslife_fix_vn` (`Asia/Ho_Chi_Minh`) | Status |
|---|---|---|---|
| `CHECK_IN` row count | `350,000` | `350,000` | **PASS** |
| Overlapping `CHECK_IN` sessions (same member) | **`0`** | **`0`** | **PASS** |
| Open `CHECK_IN` sessions (`ThoiGianRa IS NULL`, `TODAY` only) | `826` | `810` | **PASS** |
| Overlapping PT appointments (non-cancelled) | `0` | `0` | **PASS** |
| `GOI_DICH_VU` PT packages with `SoBuoiPT > 0` | `4` (`GDV09`–`GDV12`) | `4` (`GDV09`–`GDV12`) | **PASS** |
| `DANG_KY_GOI` PT subscriptions with `SoBuoiConLai > 0` | `17,994` | Populated | **PASS** |
| Invoice `TongTien` mismatch vs line items | `0` | `0` | **PASS** |
| `HOI_VIEN.TongChiTieuNam` mismatch vs current-year paid `HOA_DON` | `0` | `0` | **PASS** |
| Negative inventory (`TON_KHO.SoLuongTon < 0`) | `0` | `0` | **PASS** |
| Overlapping `LICH_SU_CONG_TAC` | `0` | `0` | **PASS** |
| Active user triggers (`step3_*`) | `9` | `9` | **PASS** |

