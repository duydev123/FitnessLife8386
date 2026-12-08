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

## 4. Stitch Branch-Manager Screens
The invoices, inventory/transfers, and member-care routes use a route-scoped monochrome palette matching the Stitch mockups. The shared brand tokens above remain unchanged for other roles.

- **Primary / text**: `#242424`
- **Canvas / cards**: `#FFFFFF`
- **Subtle surface**: `#F3F4F6`
- **Borders**: `#E5E7EB`
- **Secondary text**: `#676B75`
- **Typography / geometry**: Inter and JetBrains Mono; 6px, 8px, and 12px radii; 4px-based spacing.
- Palette overrides are scoped by `data-palette="stitch"` in `client/src/index.css`; do not copy them into the global token file unless applying the palette app-wide.

