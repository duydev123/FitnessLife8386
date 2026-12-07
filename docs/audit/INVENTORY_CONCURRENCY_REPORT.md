# Inventory & Stock Transfer Concurrency Report (Phase 2.3)

**Procedures Measured:** `sp_thanh_toan_hoa_don`, `sp_huy_hoa_don`, `sp_tao_phieu_chuyen_kho`, `sp_xuat_phieu_chuyen_kho`, `sp_nhan_phieu_chuyen_kho`, `sp_huy_phieu_chuyen_kho` (`database/step7_inventory_procedures.sql`).  
**Database:** `fitnesslife_p23_unit` (`PostgreSQL 16.16` Docker, `127.0.0.1:5434`).

---

## 1. Test Results
| Scenario | Outcome | Evidence |
|---|---|---|
| Concurrent payment race (`HD_P1` qty 6 vs `HD_P2` qty 6, `TON_KHO = 10`) | **PASS** | 1 `PAID`, 1 rolled back (`còn 4, cần 6`), `TON_KHO = 4` (never negative) |
| Direct SQL `UPDATE HOA_DON SET TrangThai='Đã thanh toán'` on product invoice | **PASS** | Blocked by `trg_hd_yeu_cau_sp_kho` |
| Repeated `sp_thanh_toan_hoa_don` | **PASS** | Rejected (`đang ở trạng thái Đã thanh toán`) |
| Cancellation (`p_HoanTraKho = TRUE`) | **PASS** | `TON_KHO` restored `4 -> 10` |
| Stock transfer dispatch (`Chờ duyệt -> Đang chuyển`) | **PASS** | Source `TON_KHO` deducted (`10 -> 6`) |
| Stock transfer receipt (`Đang chuyển -> Hoàn thành`) | **PASS** | Destination `TON_KHO` credited (`2 -> 6`) |
| Detail mutation after dispatch / invalid transitions / double receipt | **PASS** | All blocked by `trg_ctpck_bao_ve` & `trg_pck_bao_ve_trang_thai` |
| In-transit cancel (`Đang chuyển -> Hủy`, `p_HangDaHoanVeKho = TRUE`) | **PASS** | Source `TON_KHO` restored cleanly |

