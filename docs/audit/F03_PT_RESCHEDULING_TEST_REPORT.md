# Báo cáo Kiểm thử Dời lịch PT (`F03_PT_RESCHEDULING_TEST_REPORT.md`)

- **Môi trường:** Docker PostgreSQL `16.16`, database `fitnesslife_p246_test` (kết nối thực tế bằng `fitnesslife_app`, `fitnesslife_auth`, `fitnesslife_hq`).
- **Kết quả:** **22/22 kịch bản PASS** (bao gồm 2 bài test tranh chấp đồng thời bằng `ThreadPoolExecutor`).

| Mã | Kịch bản kiểm thử | Kết quả | Bằng chứng / SQLSTATE |
|---|---|---|---|
| `F03-01` | Đặt lịch mới ở chi nhánh đang hoạt động (`CN01`) | **PASS** | `LH01`, `LH02`, `LH03` tạo thành công |
| `F03-02` | Đặt lịch mới ở chi nhánh đang tạm ngừng | **PASS** | Bị chặn với `P0001` |
| `F03-03` | Dời lịch từ chi nhánh hoạt động (`CN02`) sang chi nhánh tạm ngừng (`CN01`) | **PASS** | Bị chặn với `P0001` |
| `F03-04` | Đổi giờ tập tại chi nhánh đang tạm ngừng (`CN01`) | **PASS** | Bị chặn với `P0001` |
| `F03-05` | Đổi HLV tại chi nhánh đang tạm ngừng (`CN01`) | **PASS** | Bị chặn với `P0001` |
| `F03-06` | Dời lịch từ chi nhánh tạm ngừng (`CN01`) sang chi nhánh hoạt động (`CN02`) | **PASS** | `LH01` chuyển sang `CN02` (`PT03`) thành công |
| `F03-07` | Dời lịch giữa 2 chi nhánh đang hoạt động | **PASS** | `CN02 -> CN01` thành công |
| `F03-08`–`10` | Lịch cũ giữ nguyên, hoàn thành & hủy lịch cũ sau khi tạm ngừng | **PASS** | `SoBuoiConLai` giảm đúng 1 (`10 -> 9`) khi hoàn thành `LH02`, không đổi khi hủy `LH03` |
| `F03-11` | Gắn `MaDangKy` của hội viên khác | **PASS** | Bị chặn với `P0001` |
| `F03-12` | Dời lịch vượt quá ngày hết hạn gói PT (`+200 ngày`) | **PASS** | Bị chặn với `P0001` |
| `F03-13` | Dời lịch trùng khung giờ HLV (`PT02`) | **PASS** | Bị chặn với `P0001` |
| `F03-14` | Dời lịch với HLV không công tác tại chi nhánh đích (`PT03` tại `CN01`) | **PASS** | Bị chặn với `P0001` |
| `F03-15`–`16` | Dời lịch thất bại giữ nguyên lịch cũ & số buổi còn lại | **PASS** | `LH01` vẫn ở `CN01`/`PT01`, `SoBuoiConLai = 9` |
| `F03-17` | Đồng thời tạm ngừng dịch vụ vs `sp_doi_lich_hen_pt` | **PASS** | Nhất quán, 0 deadlock |
| `F03-18` | Đồng thời hoàn thành lịch vs `sp_doi_lich_hen_pt` | **PASS** | Nhất quán, 0 deadlock |
| `F03-19` | Hoàn thành lặp lại `LH_C18` không trừ trùng buổi | **PASS** | `SoBuoiConLai` không đổi |
| `F03-20a/b` | `fitnesslife_auth` & `fitnesslife_hq` gọi `sp_doi_lich_hen_pt` | **PASS** | Bị chặn với `42501` |
| `F03-21` | Hoa hồng PT qua `fn_tinh_hoa_hong_pt_thang()` giữ nguyên | **PASS** | `PT01` nhận đủ hoa hồng hợp lệ |
| `F03-22` | Chạy lại `step10_final_business_rules.sql` trên `fresh` & `upgrade` | **PASS** | 0 lỗi, bảo toàn dữ liệu |

