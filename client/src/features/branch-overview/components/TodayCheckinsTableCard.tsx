import { RefreshCw, Search } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataTable,
  ErrorState,
  type TableColumn,
} from '../../../components/ui';
import { useBranchOverview } from '../context/branchOverviewContextInstance';
import type { CheckinStatusFilter, TodayCheckinRow } from '../types';
import { formatDurationMinutes, formatTimeHm } from '../utils/formatters';

export function TodayCheckinsTableCard() {
  const {
    checkins,
    checkinsLoading,
    checkinsError,
    search,
    statusFilter,
    page,
    pageSize,
    setSearch,
    setStatusFilter,
    setPage,
    refreshCheckins,
  } = useBranchOverview();

  const columns: readonly TableColumn<TodayCheckinRow>[] = [
    {
      key: 'memberId',
      header: 'Mã hội viên',
      render: (row) => (
        <span className="mono" style={{ fontSize: '0.8125rem', color: 'var(--fl-text-secondary)' }}>
          {row.memberId}
        </span>
      ),
    },
    {
      key: 'fullName',
      header: 'Họ và tên',
      render: (row) => (
        <span style={{ fontWeight: 600, color: 'var(--fl-text-primary)' }}>{row.fullName}</span>
      ),
    },
    {
      key: 'tierName',
      header: 'Hạng thành viên',
      render: (row) => (
        <span style={{ color: 'var(--fl-text-secondary)' }}>{row.tierName}</span>
      ),
    },
    {
      key: 'checkInTime',
      header: 'Giờ vào',
      render: (row) => (
        <span className="tabular-nums" style={{ color: 'var(--fl-text-primary)' }}>
          {formatTimeHm(row.checkInTime)}
        </span>
      ),
    },
    {
      key: 'checkOutTime',
      header: 'Giờ ra',
      render: (row) => (
        <span className="tabular-nums" style={{ color: 'var(--fl-text-secondary)' }}>
          {formatTimeHm(row.checkOutTime)}
        </span>
      ),
    },
    {
      key: 'durationMinutes',
      header: 'Thời gian tập',
      render: (row) => (
        <span className="tabular-nums" style={{ color: 'var(--fl-text-primary)' }}>
          {formatDurationMinutes(row.durationMinutes)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      align: 'right',
      render: (row) =>
        row.status === 'active' ? (
          <Badge tone="warning">Đang tập</Badge>
        ) : (
          <Badge tone="success">Hoàn tất</Badge>
        ),
    },
  ];

  const rows = checkins?.items ?? [];
  const total = checkins?.total ?? 0;
  const totalPages = checkins?.totalPages ?? 1;
  const startRecord = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endRecord = Math.min(total, page * pageSize);

  return (
    <Card>
      {/* Table Header & Controls */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          marginBottom: '16px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>
            Hội viên check-in hôm nay
          </h2>
          <Badge tone="neutral">{total}</Badge>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search
              size={14}
              color="var(--fl-text-muted)"
              style={{
                position: 'absolute',
                left: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                pointerEvents: 'none',
              }}
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã hoặc tên hội viên..."
              aria-label="Tìm mã hoặc tên hội viên"
              style={{
                padding: '7px 12px 7px 32px',
                borderRadius: 'var(--fl-radius-md)',
                border: '1px solid var(--fl-border)',
                backgroundColor: 'var(--fl-bg-surface)',
                fontSize: '0.8125rem',
                color: 'var(--fl-text-primary)',
                width: '220px',
                outline: 'none',
              }}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as CheckinStatusFilter)}
            aria-label="Lọc trạng thái check-in"
            style={{
              padding: '7px 12px',
              borderRadius: 'var(--fl-radius-md)',
              border: '1px solid var(--fl-border)',
              backgroundColor: 'var(--fl-bg-surface)',
              fontSize: '0.8125rem',
              color: 'var(--fl-text-primary)',
              cursor: 'pointer',
            }}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang tập</option>
            <option value="completed">Hoàn tất</option>
          </select>

          <Button
            variant="outline"
            size="sm"
            onClick={() => void refreshCheckins()}
            disabled={checkinsLoading}
          >
            <RefreshCw size={14} />
            Làm mới
          </Button>
        </div>
      </div>

      {/* Table Body / Error */}
      {checkinsError ? (
        <ErrorState message={checkinsError} onRetry={() => void refreshCheckins()} />
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(row) => row.checkInId}
          loading={checkinsLoading && rows.length === 0}
          emptyMessage="Chưa có hội viên check-in phù hợp với bộ lọc."
        />
      )}

      {/* Pagination Footer */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          marginTop: '14px',
          paddingTop: '12px',
          borderTop: '1px solid var(--fl-border)',
          fontSize: '0.8125rem',
          color: 'var(--fl-text-muted)',
          flexWrap: 'wrap',
        }}
      >
        <span className="tabular-nums">
          Hiển thị {startRecord}–{endRecord} / {total} bản ghi
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1 || checkinsLoading}
            onClick={() => setPage(page - 1)}
          >
            Trước
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages || checkinsLoading}
            onClick={() => setPage(page + 1)}
          >
            Sau
          </Button>
        </div>
      </div>
    </Card>
  );
}
