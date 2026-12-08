import type { ReactNode } from 'react';

export interface TableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right' | 'center';
  render: (row: T) => ReactNode;
}

interface DataTableProps<T> {
  columns: readonly TableColumn<T>[];
  rows: readonly T[];
  rowKey: (row: T) => string;
  emptyMessage?: string;
  loading?: boolean;
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  emptyMessage = 'Không có dữ liệu phù hợp.',
  loading = false,
}: DataTableProps<T>) {
  if (loading) {
    return (
      <div style={{ padding: '32px', textAlign: 'center', fontSize: '13px', color: 'var(--fl-text-muted)' }}>
        Đang tải dữ liệu bảng...
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div style={{ padding: '32px', textAlign: 'center', fontSize: '13px', color: 'var(--fl-text-muted)' }}>
        {emptyMessage}
      </div>
    );
  }

  return (
    <div style={{ overflowX: 'auto', border: '1px solid var(--fl-border)', borderRadius: 'var(--fl-radius-md)' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px', lineHeight: '20px' }}>
        <thead>
          <tr style={{ backgroundColor: 'var(--fl-sidebar-surface)', borderBottom: '1px solid var(--fl-border)' }}>
            {columns.map((col) => (
              <th
                key={col.key}
                style={{
                  padding: '10px 14px',
                  fontSize: '12px',
                  lineHeight: '16px',
                  fontWeight: 500,
                  color: 'var(--fl-text-secondary)',
                  textAlign: col.align ?? 'left',
                  whiteSpace: 'nowrap',
                }}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr
              key={rowKey(row)}
              style={{
                borderBottom: idx === rows.length - 1 ? 'none' : '1px solid var(--fl-border)',
                backgroundColor: 'var(--fl-bg-surface)',
              }}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  style={{
                    padding: '12px 14px',
                    textAlign: col.align ?? 'left',
                    color: 'var(--fl-text-primary)',
                  }}
                >
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
