# Báo cáo Tương đương Tập dữ liệu & Kết quả (`FINAL_DATASET_EQUIVALENCE_REPORT.md`)

Nguồn: `database/step6_benchmark/results/final/dataset/dataset_equivalence.json` và `query-performance/fingerprint_equivalence.json`.

## 1. Số lượng bản ghi đầu vào (`S0` = `S1` = `S2` = `S3`)
- `HOI_VIEN`: `75,000` (`hv_fp` đồng nhất)
- `HOA_DON`: `80,000` (`hd_fp` đồng nhất)
- `DANG_KY_GOI`: `80,000`+
- `CHECK_IN`: `350,426`
- `LICH_HEN_PT`: `75,000`
- `DICH_VU_CHI_NHANH`: `192`

## 2. Tương đương Kết quả Truy vấn (`SHA-256` Fingerprint)
| Workload | Số dòng | Fingerprint `S0` | Fingerprint `S1` | Fingerprint `S2` | Fingerprint `S3` | Kết luận |
|---|---:|---|---|---|---|---|
| `Q01` | 5 | `eda4d6a52eabf3b1` | `eda4d6a52eabf3b1` | `eda4d6a52eabf3b1` | `eda4d6a52eabf3b1` | **100% Khớp** |
| `Q03` | 5 | `7d93cb36dc6be950` | `7d93cb36dc6be950` | `7d93cb36dc6be950` | `7d93cb36dc6be950` | **100% Khớp** |
| `Q04` | 144 | `cb565347eda758db` | `cb565347eda758db` | `cb565347eda758db` | `cb565347eda758db` | **100% Khớp** |
| `Q05` | 12 | `24aa47a678bfa4da` | `24aa47a678bfa4da` | `24aa47a678bfa4da` | `24aa47a678bfa4da` | **100% Khớp** |
| `Q06` | 12 | `b648ea8c3d180a79` | `b648ea8c3d180a79` | `b648ea8c3d180a79` | `b648ea8c3d180a79` | **100% Khớp** |
| `Q07` | 24 | `0bf86a318cd29736` | `0bf86a318cd29736` | `0bf86a318cd29736` | `0bf86a318cd29736` | **100% Khớp** |
| `Q08` | 1 | `cd156f34ba8abc9f` | `cd156f34ba8abc9f` | `cd156f34ba8abc9f` | `cd156f34ba8abc9f` | **100% Khớp** |

