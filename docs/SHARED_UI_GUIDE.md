# Shared UI Guide — FitnessLife8386

## 1. Layout Shell (`client/src/components/layout/`)
- **`DashboardLayout`**: Renders the `#FAFAFA` `240px` desktop `Sidebar`, responsive mobile drawer (`< 1024px`), sticky `64px` `#FFFFFF` `Header` (with `Breadcrumb`, branch pill, role badge, user name, and `Đăng xuất`), and `#FFFFFF` main canvas (`max-width: 1360px`).
- **`KioskLayout`**: Touch-first `80px` `#FAFAFA` top bar (`FitnessLife — Kiosk tự động`, live branch status badge, clock, and `Thoát Kiosk` button) over a `#FFFFFF` full-screen canvas.

## 2. Design Tokens (`client/src/styles/tokens.css`)
Always reference CSS variables (`--fl-primary`, `--fl-bg-canvas`, `--fl-bg-surface`, `--fl-bg-subtle`, `--fl-sidebar-surface`, `--fl-border`, `--fl-text-primary`, `--fl-text-muted`, `--fl-success`, `--fl-warning`, `--fl-danger`, `--fl-radius-md`, etc.) instead of hardcoding hex colors in pages.

## 3. Shared UI Components (`client/src/components/ui/`)
Import from `../../components/ui`:
- `Button`: `variant` (`primary` `#242424`, `secondary`/`outline` `#FFFFFF` + `#E5E7EB` border, `ghost`, `danger` `#E40014`), `size` (`sm`, `md`, `lg`), `loading`.
- `Card`: Outlined `#FFFFFF` container with `1px solid #E5E7EB`, `8px` radius, `24px` padding, optional `title`, `subtitle`, `actions`.
- `Badge`: `tone` (`neutral`, `primary`, `success`, `warning`, `danger`, `info`).
- `FormField`, `TextInput`, `Select`: Standard form labels, validation `error`, `hint`, and bordered controls.
- `DataTable`: `columns`, `rows`, `rowKey`, `loading`, `emptyMessage`. Use `.mono` for IDs and `.tabular-nums` for numbers/timestamps.
- `Chart`: Minimalist `#242424` bar chart with `tabular-nums` labels.
- `Modal`, `Drawer`, `Calendar`, `LoadingState`, `EmptyState`, `ErrorState`.

## 4. Compatibility for Other Modules
All `ScaffoldPage` placeholders (`/member/*`, `/front-desk`, `/front-desk/members`, `/front-desk/pos`, `/trainer/*`, `/branch-manager/staff|inventory|invoices`, `/hq/catalog|operations`) automatically inherit the synchronized `DashboardLayout`, `Sidebar`, `Header`, and `Breadcrumb` without altering any routes or API contracts.

