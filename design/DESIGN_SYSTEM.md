# FitnessLife8386 Design System

## 1. Design Tokens
Canonical tokens are defined in [design-tokens.json](./design-tokens.json) and mirrored into CSS custom properties in [tokens.css](../client/src/styles/tokens.css).

- **Brand Primary**: `#0F766E` (`--fl-primary`)
- **Brand Secondary**: `#F97316` (`--fl-secondary`)
- **Neutral Canvas / Surface**: `#F8FAFC` / `#FFFFFF`
- **Typography**: `Inter` (UI + `tabular-nums` for VND currency & counts), `JetBrains Mono` (entity IDs such as `MaHoiVien`, `MaHoaDon`, `MaCheckIn`).

## 2. Role Accent Mapping
- `member`: `#0F766E`
- `front_desk`: `#0284C7`
- `personal_trainer`: `#EA580C`
- `branch_manager`: `#7C3AED`
- `headquarters`: `#0F172A`
- `kiosk`: `#0D9488`

## 3. Core Component Primitives (`client/src/components/ui/`)
`Button`, `Card`, `Badge`, `FormField`, `TextInput`, `DataTable`, `Calendar`, `Chart`, `Modal`, `Drawer`, `LoadingState`, `EmptyState`, `ErrorState`.

