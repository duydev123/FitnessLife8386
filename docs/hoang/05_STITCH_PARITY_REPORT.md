# 05 — Stitch Parity Report (Hoang Module)

| Screen | Route | Stitch Reference | Parity Status | Notes |
|---|---|---|---|---|
| Kiosk Check-in | `/kiosk` | `design/stitch/kiosk/kiosk-checkin/SCREEN_SPEC.md` | **Aligned** | Implements `Check-in / Check-out`, touch-friendly form, waiting/success/error states, and live branch occupancy badge. |
| Front Desk Check-in | `/front-desk/checkin` | `UIDEC-08` (shares `/api/v1/checkin`) | **Aligned** | Shares check-in/out API with Kiosk and adds branch check-in history table & quick check-out. |
| Branch Overview | `/branch-manager` | `design/stitch/branch-manager/branch-overview/SCREEN_SPEC.md` | **Aligned** | Implements `Tổng quan chi nhánh`, KPI cards, monthly revenue & check-in charts, and active check-in table. |
| HQ Executive Overview | `/hq` | `design/stitch/headquarters/hq-overview/SCREEN_SPEC.md` | **Aligned** | Implements `Tổng quan toàn hệ thống`, branch revenue comparison chart, channel mix, MV refresh trigger, and ranked branch table. |

Note: Visual styling uses the project's shared component library (`client/src/components/ui/`) and CSS design tokens (`--fl-*`).

