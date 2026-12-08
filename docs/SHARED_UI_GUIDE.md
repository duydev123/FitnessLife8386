# Shared UI Guide — FitnessLife8386 (Stitch Synchronized)

Tài liệu hướng dẫn chính thức cho toàn bộ thành viên nhóm khi phát triển giao diện trên **FitnessLife8386**. Toàn bộ hệ thống thiết kế được đồng bộ trực tiếp với **Stitch Project `6787140678792170054`** (*FitnessLife — Cal.com Minimalist SaaS*).

---

## 1. Bảng màu chính thức (Color Palette)

| Nhóm | Token CSS | Giá trị Hex | Mục đích sử dụng |
|---|---|---|---|
| **Primary / Ink** | `--fl-primary` | `#242424` | Nút hành động chính, logo, điểm nhấn chính |
| **On Primary** | `--fl-on-primary` | `#FFFFFF` | Chữ/icon trên nền `--fl-primary` |
| **Canvas & Surface** | `--fl-bg-canvas`, `--fl-bg-surface` | `#FFFFFF` | Nền trang chính, nền `Card`, `Header`, `DataTable` |
| **Subtle Surface** | `--fl-bg-subtle` | `#F3F4F6` | Nền phụ, pill trạng thái, vùng hover |
| **Sidebar Surface** | `--fl-sidebar-surface` | `#FAFAFA` | Nền `Sidebar` và `KioskLayout` header |
| **Sidebar Ink** | `--fl-sidebar-ink` | `#171717` | Chữ tiêu đề và mục đang active trên Sidebar |
| **Border & Focus** | `--fl-border`, `--fl-focus-ring` | `#E5E7EB`, `#9CA3AF` | Đường viền mảnh `1px`, focus ring |
| **Text Primary** | `--fl-text-primary` | `#242424` | Nội dung chính |
| **Text Secondary / Muted** | `--fl-text-secondary`, `--fl-text-muted` | `#676B75` | Mô tả phụ, label cột, breadcrumb |
| **Success** | `--fl-success` / `--fl-success-soft` | `#15803D` / `#F0FDF4` | Trạng thái hoạt động, check-in hợp lệ (`#166534` text) |
| **Warning** | `--fl-warning` / `--fl-warning-soft` | `#B45309` / `#FFFBEB` | Cảnh báo sắp hết hạn, tồn kho thấp (`#92400E` text) |
| **Destructive** | `--fl-danger` / `--fl-danger-soft` | `#E40014` / `#FEF2F2` | Hủy hóa đơn, lỗi nghiệp vụ, xóa (`#991B1B` text) |

---

## 2. Typography

Được nạp qua Google Fonts trong `client/index.html`:
- **Sans-serif chính (`--fl-font-sans`)**: `'Inter', system-ui, sans-serif` — dùng cho toàn bộ UI tiếng Việt có dấu.
- **Monospace (`--fl-font-mono`)**: `'JetBrains Mono', monospace` — dùng với class `.mono` cho mã thực thể (`MaHoiVien`, `MaHoaDon`, `MaCheckIn`, `MaChiNhanh`).
- **Số liệu thẳng hàng**: Luôn gắn class `.tabular-nums` cho tiền tệ VND (`2.450.000 ₫`), số lượng, ngày/giờ và cột số trong bảng.

---

## 3. Design Tokens (`client/src/styles/tokens.css`)

- **Khoảng cách**: `--fl-space-xs` (`4px`), `--fl-space-sm` (`8px`), `--fl-space-md` (`12px`), `--fl-space-lg` (`16px`), `--fl-space-xl` (`24px`), `--fl-space-2xl` (`32px`), `--fl-space-3xl` (`48px`).
- **Bo góc**: `--fl-radius-sm` (`6px`), `--fl-radius-md` (`8px` — mặc định cho button/input/card/table), `--fl-radius-lg` (`12px` — modal/drawer), `--fl-radius-full` (`9999px` — badge/pill).
- **Layout**: `--fl-sidebar-width` (`240px`), `--fl-header-height` (`64px`).
- **Phân tầng (Elevation)**: Phẳng, ưu tiên đường viền mảnh `1px solid var(--fl-border)` (`--fl-shadow-sm: none`), chỉ dùng bóng nhẹ `--fl-shadow-md` / `--fl-shadow-lg` cho `Modal` và `Drawer`.

---

## 4. Cách sử dụng Layout

Toàn bộ các route nghiệp vụ được bọc sẵn trong `client/src/app/router.tsx`:
- **`DashboardLayout`**: Dùng cho 5 vai trò quản lý/vận hành (`member`, `front_desk`, `personal_trainer`, `branch_manager`, `headquarters`). Tự động cung cấp `Sidebar` (`#FAFAFA`, responsive drawer dưới `1024px`), `Header` (`64px`, gồm `Breadcrumb`, branch pill, role badge, tên user và nút `Đăng xuất`), và vùng `<main>` (`max-width: 1360px`).
- **`KioskLayout`**: Dùng riêng cho vai trò `kiosk` (`/kiosk`), với thanh top bar `80px` `#FAFAFA`, đồng hồ thời gian thực và nút `Thoát Kiosk`.

---

## 5. Cách sử dụng Shared Components (`client/src/components/ui/`)

Import thống nhất từ `../../components/ui`:

- **`Button`**: `variant` (`primary`, `secondary`, `outline`, `ghost`, `danger`), `size` (`sm`, `md`, `lg`), `loading`.
- **`Card`**: `title`, `subtitle`, `actions`, `children`.
- **`Badge`**: `tone` (`neutral`, `primary`, `success`, `warning`, `danger`, `info`).
- **`FormField`, `TextInput`, `Select`**: Hỗ trợ `label`, `htmlFor`, `error`, `hint`.
- **`DataTable`**: `columns`, `rows`, `rowKey`, `loading`, `emptyMessage`.
- **`Chart`**: Biểu đồ cột tối giản (`data: { label, value }[]`, `unit`).
- **`Calendar`**: Lịch sự kiện theo khung giờ (`events`, `emptyLabel`).
- **`Modal` & `Drawer`**: Hộp thoại và ngăn kéo trượt hỗ trợ phím `Escape`.
- **`LoadingState`, `EmptyState`, `ErrorState`**: Các trạng thái phản hồi chuẩn.

---

## 6. Ví dụ triển khai màn hình mới

```tsx
import { useState } from 'react';
import { Badge, Button, Card, DataTable, FormField, Select, TextInput, type TableColumn } from '../../components/ui';

interface ItemRow {
  id: string;
  name: string;
  status: string;
  amount: number;
}

export function ExampleFeaturePage() {
  const [keyword, setKeyword] = useState('');
  const [filter, setFilter] = useState('all');

  const columns: TableColumn<ItemRow>[] = [
    { key: 'id', header: 'Mã', render: (r) => <span className="mono">{r.id}</span> },
    { key: 'name', header: 'Tên', render: (r) => <strong>{r.name}</strong> },
    { key: 'status', header: 'Trạng thái', render: (r) => <Badge tone="success">{r.status}</Badge> },
    {
      key: 'amount',
      header: 'Số tiền',
      align: 'right',
      render: (r) => <span className="tabular-nums">{r.amount.toLocaleString('vi-VN')} ₫</span>,
    },
  ];

  return (
    <div style={{ display: 'grid', gap: '24px' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ margin: 0, fontSize: '24px', lineHeight: '32px', fontWeight: 600 }}>Tiêu đề màn hình</h1>
        <Button variant="primary">Thao tác chính</Button>
      </header>

      <Card title="Bộ lọc">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
          <FormField label="Từ khóa" htmlFor="search-input">
            <TextInput id="search-input" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
          </FormField>
          <FormField label="Trạng thái" htmlFor="status-select">
            <Select id="status-select" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">Tất cả</option>
              <option value="active">Đang hoạt động</option>
            </Select>
          </FormField>
        </div>
      </Card>

      <Card title="Danh sách dữ liệu">
        <DataTable columns={columns} rows={[]} rowKey={(r) => r.id} />
      </Card>
    </div>
  );
}
```

---

## 7. Quy tắc bắt buộc cho toàn nhóm

1. **Không hardcode màu sắc**: Luôn dùng biến CSS (`var(--fl-primary)`, `var(--fl-border)`, `var(--fl-text-muted)`, v.v.) trong `tokens.css`, không tự đặt mã hex riêng lẻ trong từng trang.
2. **Không tạo Header hoặc Sidebar riêng**: Mọi màn hình phải chạy bên trong `DashboardLayout` hoặc `KioskLayout` của `router.tsx`.
3. **Không tạo component UI trùng lặp**: Tái sử dụng `Button`, `Card`, `Badge`, `DataTable`, `FormField`, `Modal`, `Drawer` từ `client/src/components/ui/`.

---

## 8. Cách tham chiếu thiết kế Stitch

- **Stitch Project ID**: `6787140678792170054`
- **Tài liệu cục bộ**: Kiểm tra thư mục `design/stitch/<vai-tro>/<man-hinh>/` gồm:
  - `SCREEN_SPEC.md` (tiêu đề, bảng, cột chuẩn)
  - `DATA_REQUIREMENTS.md` (mapping dữ liệu DB)
  - `INTERACTIONS.md` (luồng tương tác)
  - `index.html` (bố cục HTML/Tailwind tham chiếu trực tiếp từ Stitch)
