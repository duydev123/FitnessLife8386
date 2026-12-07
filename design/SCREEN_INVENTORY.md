# FitnessLife8386 — Stitch Screen Inventory

- **Stitch Project**: `FitnessLife` (`projects/6787140678792170054`)
- **Design System Node**: `node_2093760496511776472` (`FitnessLife — Hệ thống thiết kế`, `DESIGN_SYSTEM_INSTANCE`)
- **Total Screen Instances**: 20 (`SCREEN_INSTANCE`)
- **Repository Location**: `design/stitch/<role>/<screen-slug>/`

## 1. Complete Screen Inventory (20 Screens)

| # | Role | Screen Slug | Stitch Node ID | Screen Title (Stitch) | HTML Size (bytes) | Folder |
|---|---|---|---|---|---:|---|
| 1 | `auth` | `login` | `node_2028698158205939006` | Đăng nhập — FitnessLife | 1,062,423 | `design/stitch/auth/login/` |
| 2 | `kiosk` | `kiosk-checkin` | `node_14654380024501511489` | Kiosk Check-in — FitnessLife | 27,317 | `design/stitch/kiosk/kiosk-checkin/` |
| 3 | `member` | `member-overview` | `node_7274657717282284576` | Tổng quan hội viên — FitnessLife | 44,287 | `design/stitch/member/member-overview/` |
| 4 | `member` | `member-store` | `node_9125134866142392567` | Cửa hàng — FitnessLife | 2,285,055 | `design/stitch/member/member-store/` |
| 5 | `member` | `member-pt-booking` | `node_7932556783176438290` | Đặt lịch PT — FitnessLife | 5,070,663 | `design/stitch/member/member-pt-booking/` |
| 6 | `member` | `member-history-reviews` | `node_8035140155384579752` | Lịch sử & đánh giá — FitnessLife | 4,939,515 | `design/stitch/member/member-history-reviews/` |
| 7 | `frontdesk` | `frontdesk-members` | `node_9177785325664178321` | Quản lý hội viên — FitnessLife | 61,337 | `design/stitch/frontdesk/frontdesk-members/` |
| 8 | `frontdesk` | `frontdesk-pos` | `node_3041277060800296364` | Quầy thanh toán — FitnessLife | 59,287 | `design/stitch/frontdesk/frontdesk-pos/` |
| 9 | `frontdesk` | `frontdesk-pt-appointments` | `node_10240338318759348756` | Quản lý lịch hẹn PT — FitnessLife | 2,596,021 | `design/stitch/frontdesk/frontdesk-pt-appointments/` |
| 10 | `trainer` | `trainer-shifts` | `node_11066060884583819734` | Đăng ký ca làm việc — FitnessLife | 823,546 | `design/stitch/trainer/trainer-shifts/` |
| 11 | `trainer` | `trainer-schedule` | `node_14934597328930188374` | Lịch dạy cá nhân — FitnessLife | 839,814 | `design/stitch/trainer/trainer-schedule/` |
| 12 | `trainer` | `trainer-reviews-stats` | `node_7795204395214129787` | Đánh giá & thống kê — FitnessLife | 823,459 | `design/stitch/trainer/trainer-reviews-stats/` |
| 13 | `branch-manager` | `branch-overview` | `node_12187779550530745713` | Tổng quan chi nhánh — FitnessLife | 54,620 | `design/stitch/branch-manager/branch-overview/` |
| 14 | `branch-manager` | `branch-invoices` | `node_2172646300619377629` | Quản lý hóa đơn — FitnessLife | 69,470 | `design/stitch/branch-manager/branch-invoices/` |
| 15 | `branch-manager` | `branch-inventory` | `node_14980039811055589990` | Kho hàng & chuyển kho — FitnessLife | 88,219 | `design/stitch/branch-manager/branch-inventory/` |
| 16 | `branch-manager` | `branch-operations-care` | `node_13976808259286591122` | Vận hành & chăm sóc hội viên — FitnessLife | 71,987 | `design/stitch/branch-manager/branch-operations-care/` |
| 17 | `headquarters` | `hq-overview` | `node_5768420318272345709` | Tổng quan toàn hệ thống — FitnessLife | 51,917 | `design/stitch/headquarters/hq-overview/` |
| 18 | `headquarters` | `hq-catalog` | `node_2609924816577172264` | Quản lý danh mục — FitnessLife | 81,125 | `design/stitch/headquarters/hq-catalog/` |
| 19 | `headquarters` | `hq-payroll-commission` | `node_12126096104128462491` | Lương & hoa hồng PT — FitnessLife | 72,579 | `design/stitch/headquarters/hq-payroll-commission/` |
| 20 | `headquarters` | `hq-hr-transfers` | `node_4706173781513707936` | Nhân sự & điều chuyển — FitnessLife | 73,003 | `design/stitch/headquarters/hq-hr-transfers/` |

## 2. Role Summary & Reconciliation with Earlier 21-Screen Count

- **Auth (`1`)**: `login` consolidates 6 interactive states (Login, Register, OTP Verify, Forgot Password, Reset Password, Complete Profile) plus Google OAuth in a single screen.
- **Kiosk (`1`)**: `kiosk-checkin` handles waiting, member-found confirmation, and member-not-found states.
- **Member (`4`)**: `member-overview`, `member-store`, `member-pt-booking`, `member-history-reviews`.
- **Front Desk (`3`)**: `frontdesk-members`, `frontdesk-pos`, `frontdesk-pt-appointments`. Note: No separate `frontdesk-overview` or `frontdesk-checkin` screen exists in Stitch (check-in is covered by `kiosk-checkin`, and daily branch check-in monitoring is in `branch-overview`).
- **Trainer (`3`)**: `trainer-shifts`, `trainer-schedule`, `trainer-reviews-stats`.
- **Branch Manager (`4`)**: `branch-overview`, `branch-invoices`, `branch-inventory`, `branch-operations-care`.
- **Headquarters (`4`)**: `hq-overview`, `hq-catalog`, `hq-payroll-commission`, `hq-hr-transfers`.
- **Non-Screen Node (`1`)**: `node_2093760496511776472` (`FitnessLife — Hệ thống thiết kế`, `DESIGN_SYSTEM_INSTANCE`) accounts for the 21st node in the Stitch project.
