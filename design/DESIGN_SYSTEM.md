# FitnessLife8386 Design System (Stitch Synchronized)

## 1. Source of Truth
Synchronized directly with Stitch Project `6787140678792170054` (*FitnessLife — Cal.com Minimalist SaaS*) and mirrored into [tokens.css](../client/src/styles/tokens.css) and [index.css](../client/src/index.css).

## 2. Color Palette
- **Primary / Ink**: `#242424` (`--fl-primary`), On-Primary: `#FFFFFF` (`--fl-on-primary`)
- **Canvas & Surface Container**: `#FFFFFF` (`--fl-bg-canvas`, `--fl-bg-surface`)
- **Subtle Surface**: `#F3F4F6` (`--fl-bg-subtle`)
- **Sidebar Surface / Ink**: `#FAFAFA` (`--fl-sidebar-surface`) / `#171717` (`--fl-sidebar-ink`)
- **Borders & Focus Ring**: `#E5E7EB` (`--fl-border`), `#9CA3AF` (`--fl-focus-ring`)
- **Muted / Secondary Text**: `#676B75` (`--fl-text-secondary`, `--fl-text-muted`)
- **Semantic Status**:
  - Success: `#15803D` / container `#F0FDF4` / text `#166534`
  - Warning: `#B45309` / container `#FFFBEB` / text `#92400E`
  - Destructive: `#E40014` / container `#FEF2F2` / text `#991B1B`
- **Chart Gray**: `#777778` (`--fl-chart-gray`)

## 3. Typography, Shapes & Elevation
- **Fonts**: `Inter` (UI + `.tabular-nums` for VND currency and KPI counts), `JetBrains Mono` (`.mono` for entity IDs `MaHoiVien`, `MaHoaDon`, `MaCheckIn`, `MaChiNhanh`).
- **Icons**: `lucide-react`.
- **Radius**: `6px` (`--fl-radius-sm`), `8px` (`--fl-radius-md`), `12px` (`--fl-radius-lg`), `9999px` (`--fl-radius-full`).
- **Elevation**: Flat border-first (`1px solid #E5E7EB`, no heavy shadows; subtle `0 4px 12px rgba(0,0,0,0.06)` only on modals/popovers).

## 4. Core Component Primitives (`client/src/components/ui/`)
`Button`, `Card`, `Badge`, `FormField`, `TextInput`, `Select`, `DataTable`, `Pagination`, `Calendar`, `Chart`, `Modal`, `Drawer`, `LoadingState`, `EmptyState`, `ErrorState`.
