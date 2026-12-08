import {
  Activity,
  Award,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  RotateCcw,
  Search,
  Star,
  UserX,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataTable,
  Drawer,
  EmptyState,
  ErrorState,
  LoadingState,
  type TableColumn,
} from '../../components/ui';
import { formatDateTimeVn, formatVnd } from '../branch-overview/utils/formatters';
import { BranchOperationsProvider } from './context/BranchOperationsContext';
import { useBranchOperations } from './context/branchOperationsContextInstance';
import type { BranchServiceItem, MemberCareRow, TrainerPerformanceRow } from './types';

function maskPhone(phone: string): string {
  if (phone.length < 7) return phone;
  return `${phone.slice(0, 4)} *** ${phone.slice(-3)}`;
}

function formatIsoDateVn(iso: string): string {
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

function formatDateOnly(isoTs: string | null): string {
  if (!isoTs) return 'Chưa có';
  const dt = new Date(isoTs);
  if (Number.isNaN(dt.getTime())) return '—';
  const dd = String(dt.getDate()).padStart(2, '0');
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${dt.getFullYear()}`;
}

function BranchOperationsContent() {
  const {
    mainTab,
    setMainTab,
    careSubTab,
    setCareSubTab,
    summary,
    summaryLoading,
    summaryError,
    members,
    membersLoading,
    membersError,
    search,
    expiringDays,
    inactiveDays,
    page,
    pageSize,
    setSearch,
    setExpiringDays,
    setInactiveDays,
    setPage,
    resetMemberFilters,
    services,
    servicesLoading,
    servicesError,
    togglingPackageId,
    toggleServiceStatus,
    trainers,
    trainersLoading,
    trainersError,
    trainerMonth,
    trainerYear,
    goToPrevTrainerMonth,
    goToNextTrainerMonth,
    selectedTrainer,
    trainerHistory,
    trainerHistoryLoading,
    openTrainerHistory,
    closeTrainerHistory,
    selectedMember,
    setSelectedMember,
    refreshAll,
  } = useBranchOperations();

  const memberColumns: readonly TableColumn<MemberCareRow>[] = [
    {
      key: 'memberId',
      header: 'Mã hội viên',
      render: (r) => <span className="mono" style={{ fontSize: '0.8125rem' }}>{r.memberId}</span>,
    },
    {
      key: 'fullName',
      header: 'Họ và tên',
      render: (r) => <span style={{ fontWeight: 600 }}>{r.fullName}</span>,
    },
    {
      key: 'phone',
      header: 'Số điện thoại',
      render: (r) => <span className="tabular-nums">{maskPhone(r.phone)}</span>,
    },
    {
      key: 'packageName',
      header: 'Gói tập hiện tại',
      render: (r) => <span>{r.packageName}</span>,
    },
    {
      key: 'expiryDate',
      header: 'Ngày hết hạn',
      render: (r) => <span className="tabular-nums">{formatIsoDateVn(r.expiryDate)}</span>,
    },
    {
      key: 'lastCheckInAt',
      header: 'Check-in gần nhất',
      render: (r) => <span className="tabular-nums">{formatDateOnly(r.lastCheckInAt)}</span>,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (r) =>
        careSubTab === 'expiring' ? (
          <Badge tone={r.daysRemaining <= 7 ? 'danger' : 'warning'}>
            Còn {r.daysRemaining} ngày
          </Badge>
        ) : (
          <Badge tone="warning">
            {r.daysSinceLastCheckIn !== null ? `${r.daysSinceLastCheckIn} ngày chưa đến` : 'Chưa check-in'}
          </Badge>
        ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (r) => (
        <Button variant="outline" size="sm" onClick={() => setSelectedMember(r)}>
          Chi tiết
        </Button>
      ),
    },
  ];

  const serviceColumns: readonly TableColumn<BranchServiceItem>[] = [
    {
      key: 'packageId',
      header: 'Mã gói',
      render: (r) => <span className="mono">{r.packageId}</span>,
    },
    {
      key: 'packageName',
      header: 'Tên gói dịch vụ',
      render: (r) => <span style={{ fontWeight: 600 }}>{r.packageName}</span>,
    },
    {
      key: 'category',
      header: 'Phân loại',
      render: (r) => <Badge tone="neutral">{r.category}</Badge>,
    },
    {
      key: 'unitPrice',
      header: 'Đơn giá niêm yết',
      align: 'right',
      render: (r) => <span className="tabular-nums">{formatVnd(r.unitPrice)}</span>,
    },
    {
      key: 'status',
      header: 'Trạng thái tại chi nhánh',
      render: (r) =>
        r.status === 'Đang hoạt động' ? (
          <Badge tone="success">Đang hoạt động</Badge>
        ) : (
          <Badge tone="danger">Tạm ngừng</Badge>
        ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (r) => {
        const nextStatus = r.status === 'Đang hoạt động' ? 'Tạm ngừng' : 'Đang hoạt động';
        return (
          <Button
            variant="outline"
            size="sm"
            loading={togglingPackageId === r.packageId}
            onClick={() => void toggleServiceStatus(r.packageId, nextStatus)}
          >
            {r.status === 'Đang hoạt động' ? 'Tạm ngừng bán' : 'Mở lại dịch vụ'}
          </Button>
        );
      },
    },
  ];

  const trainerColumns: readonly TableColumn<TrainerPerformanceRow>[] = [
    {
      key: 'staffId',
      header: 'Mã HLV',
      render: (r) => <span className="mono">{r.staffId}</span>,
    },
    {
      key: 'fullName',
      header: 'Huấn luyện viên',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{r.fullName}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>{r.phone}</div>
        </div>
      ),
    },
    {
      key: 'completedSessionsMonth',
      header: 'Buổi hoàn thành (tháng)',
      align: 'right',
      render: (r) => <span className="tabular-nums" style={{ fontWeight: 600 }}>{r.completedSessionsMonth}</span>,
    },
    {
      key: 'scheduledSessionsMonth',
      header: 'Buổi đã đặt',
      align: 'right',
      render: (r) => <span className="tabular-nums">{r.scheduledSessionsMonth}</span>,
    },
    {
      key: 'cancelledSessionsMonth',
      header: 'Buổi hủy',
      align: 'right',
      render: (r) => <span className="tabular-nums">{r.cancelledSessionsMonth}</span>,
    },
    {
      key: 'avgRating',
      header: 'Đánh giá trung bình',
      align: 'right',
      render: (r) =>
        r.avgRating !== null ? (
          <span className="tabular-nums" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
            <Star size={14} fill="#f59e0b" color="#f59e0b" />
            {r.avgRating.toFixed(1)} ({r.ratingCount})
          </span>
        ) : (
          <span style={{ color: 'var(--fl-text-muted)' }}>Chưa có đánh giá</span>
        ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (r) => (
        <Button variant="outline" size="sm" onClick={() => openTrainerHistory(r)}>
          Lịch sử công tác
        </Button>
      ),
    },
  ];

  const memberRows = members?.items ?? [];
  const memberTotal = members?.total ?? 0;
  const memberTotalPages = members?.totalPages ?? 1;
  const startRec = memberTotal === 0 ? 0 : (page - 1) * pageSize + 1;
  const endRec = Math.min(memberTotal, page * pageSize);

  const inputStyle = {
    padding: '7px 10px',
    borderRadius: 'var(--fl-radius-md)',
    border: '1px solid var(--fl-border)',
    backgroundColor: 'var(--fl-bg-surface)',
    fontSize: '0.8125rem',
    color: 'var(--fl-text-primary)',
    width: '100%',
  } as const;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div>
        <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.02em' }}>
          Vận hành & chăm sóc hội viên
        </h1>
        <p style={{ margin: '4px 0 0', fontSize: '0.875rem', color: 'var(--fl-text-muted)' }}>
          Theo dõi trạng thái dịch vụ, chăm sóc hội viên và hiệu suất huấn luyện viên tại chi nhánh.
        </p>
      </div>

      {summaryError && <ErrorState message={summaryError} onRetry={refreshAll} />}

      {/* 4 KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '16px' }}>
        <Card style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', color: 'var(--fl-text-secondary)' }}>
            <span>Dịch vụ đang hoạt động</span>
            <Activity size={16} color="var(--fl-text-muted)" />
          </div>
          <div className="tabular-nums" style={{ margin: '8px 0 4px', fontSize: '1.5rem', fontWeight: 700 }}>
            {summaryLoading && !summary
              ? '—'
              : `${summary?.activeServicesCount ?? 0}/${summary?.totalServicesCount ?? 0}`}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>
            Tại {summary?.branchName ?? 'chi nhánh'}
          </div>
        </Card>

        <Card style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', color: 'var(--fl-text-secondary)' }}>
            <span>Hội viên sắp hết hạn</span>
            <CalendarClock size={16} color="var(--fl-text-muted)" />
          </div>
          <div className="tabular-nums" style={{ margin: '8px 0 4px', fontSize: '1.5rem', fontWeight: 700 }}>
            {summaryLoading && !summary ? '—' : (summary?.expiringMembersCount ?? 0)}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Cần nhắc gia hạn gói tập</div>
        </Card>

        <Card style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', color: 'var(--fl-text-secondary)' }}>
            <span>Hội viên lâu chưa quay lại</span>
            <UserX size={16} color="var(--fl-text-muted)" />
          </div>
          <div className="tabular-nums" style={{ margin: '8px 0 4px', fontSize: '1.5rem', fontWeight: 700 }}>
            {summaryLoading && !summary ? '—' : (summary?.inactiveMembersCount ?? 0)}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Chưa check-in thời gian dài</div>
        </Card>

        <Card style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', color: 'var(--fl-text-secondary)' }}>
            <span>HLV thuộc chi nhánh</span>
            <Award size={16} color="var(--fl-text-muted)" />
          </div>
          <div className="tabular-nums" style={{ margin: '8px 0 4px', fontSize: '1.5rem', fontWeight: 700 }}>
            {summaryLoading && !summary ? '—' : (summary?.trainersCount ?? 0)}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Phụ trách tại chi nhánh</div>
        </Card>
      </div>

      {/* Main Tabs */}
      <div style={{ display: 'flex', gap: '20px', borderBottom: '1px solid var(--fl-border)' }}>
        {(
          [
            { id: 'member_care', label: 'Chăm sóc hội viên' },
            { id: 'services', label: 'Trạng thái dịch vụ' },
            { id: 'trainers', label: 'Hiệu suất HLV' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMainTab(tab.id)}
            style={{
              background: 'none',
              border: 'none',
              borderBottom: mainTab === tab.id ? '2px solid #18181b' : '2px solid transparent',
              padding: '10px 4px',
              fontSize: '0.875rem',
              fontWeight: mainTab === tab.id ? 600 : 500,
              color: mainTab === tab.id ? 'var(--fl-text-primary)' : 'var(--fl-text-muted)',
              cursor: 'pointer',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {mainTab === 'member_care' && (
        <>
          <Card style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
              <div
                style={{
                  display: 'inline-flex',
                  padding: '3px',
                  borderRadius: 'var(--fl-radius-md)',
                  backgroundColor: 'var(--fl-bg-subtle)',
                  border: '1px solid var(--fl-border)',
                  gap: '2px',
                }}
              >
                <button
                  type="button"
                  onClick={() => setCareSubTab('expiring')}
                  style={{
                    border: 'none',
                    borderRadius: 'var(--fl-radius-sm)',
                    padding: '6px 12px',
                    fontSize: '0.8125rem',
                    fontWeight: careSubTab === 'expiring' ? 600 : 500,
                    backgroundColor: careSubTab === 'expiring' ? 'var(--fl-bg-surface)' : 'transparent',
                    boxShadow: careSubTab === 'expiring' ? 'var(--fl-shadow-sm)' : 'none',
                    cursor: 'pointer',
                  }}
                >
                  Sắp hết hạn gói ({summary?.expiringMembersCount ?? 0})
                </button>
                <button
                  type="button"
                  onClick={() => setCareSubTab('inactive')}
                  style={{
                    border: 'none',
                    borderRadius: 'var(--fl-radius-sm)',
                    padding: '6px 12px',
                    fontSize: '0.8125rem',
                    fontWeight: careSubTab === 'inactive' ? 600 : 500,
                    backgroundColor: careSubTab === 'inactive' ? 'var(--fl-bg-surface)' : 'transparent',
                    boxShadow: careSubTab === 'inactive' ? 'var(--fl-shadow-sm)' : 'none',
                    cursor: 'pointer',
                  }}
                >
                  Lâu ngày chưa quay lại ({summary?.inactiveMembersCount ?? 0})
                </button>
              </div>

              <Button variant="outline" size="sm" onClick={resetMemberFilters}>
                <RotateCcw size={13} />
                Xóa bộ lọc
              </Button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '12px' }}>
              <div>
                <label htmlFor="care-search" style={{ display: 'block', fontSize: '0.75rem', color: 'var(--fl-text-muted)', marginBottom: '4px' }}>
                  Tìm kiếm hội viên
                </label>
                <div style={{ position: 'relative' }}>
                  <Search size={14} color="var(--fl-text-muted)" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    id="care-search"
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Nhập mã hội viên, họ tên hoặc số điện thoại..."
                    style={{ ...inputStyle, paddingLeft: '32px' }}
                  />
                </div>
              </div>

              {careSubTab === 'expiring' ? (
                <div>
                  <label htmlFor="expiring-days" style={{ display: 'block', fontSize: '0.75rem', color: 'var(--fl-text-muted)', marginBottom: '4px' }}>
                    Thời hạn sắp hết gói
                  </label>
                  <select
                    id="expiring-days"
                    value={expiringDays}
                    onChange={(e) => setExpiringDays(Number(e.target.value))}
                    style={inputStyle}
                  >
                    <option value={7}>Trong 7 ngày tới</option>
                    <option value={15}>Trong 15 ngày tới</option>
                    <option value={30}>Trong 30 ngày tới</option>
                    <option value={60}>Trong 60 ngày tới</option>
                  </select>
                </div>
              ) : (
                <div>
                  <label htmlFor="inactive-days" style={{ display: 'block', fontSize: '0.75rem', color: 'var(--fl-text-muted)', marginBottom: '4px' }}>
                    Thời gian chưa check-in
                  </label>
                  <select
                    id="inactive-days"
                    value={inactiveDays}
                    onChange={(e) => setInactiveDays(Number(e.target.value))}
                    style={inputStyle}
                  >
                    <option value={7}>Trên 7 ngày</option>
                    <option value={14}>Trên 14 ngày</option>
                    <option value={30}>Trên 30 ngày</option>
                    <option value={60}>Trên 60 ngày</option>
                  </select>
                </div>
              )}
            </div>
          </Card>

          <Card>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>
                  {careSubTab === 'expiring' ? 'Hội viên sắp hết hạn gói' : 'Hội viên lâu ngày chưa quay lại'}
                </h2>
                <Badge tone="neutral">{memberTotal}</Badge>
              </div>
              <Button variant="outline" size="sm" onClick={refreshAll} disabled={membersLoading}>
                <RefreshCw size={14} />
                Làm mới
              </Button>
            </div>

            {membersError ? (
              <ErrorState message={membersError} onRetry={refreshAll} />
            ) : (
              <DataTable
                columns={memberColumns}
                rows={memberRows}
                rowKey={(r) => r.subscriptionId}
                loading={membersLoading && memberRows.length === 0}
                emptyMessage="Không có hội viên nào cần chăm sóc trong danh sách này."
              />
            )}

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: '14px',
                paddingTop: '12px',
                borderTop: '1px solid var(--fl-border)',
                fontSize: '0.8125rem',
                color: 'var(--fl-text-muted)',
              }}
            >
              <span className="tabular-nums">
                Hiển thị {startRec}–{endRec} / {memberTotal} hội viên
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Button variant="outline" size="sm" disabled={page <= 1 || membersLoading} onClick={() => setPage(page - 1)}>
                  Trước
                </Button>
                <span className="tabular-nums">
                  Trang {page} / {memberTotalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= memberTotalPages || membersLoading}
                  onClick={() => setPage(page + 1)}
                >
                  Sau
                </Button>
              </div>
            </div>
          </Card>
        </>
      )}

      {mainTab === 'services' && (
        <Card
          title="Trạng thái dịch vụ tại chi nhánh"
          subtitle="Tạm ngừng dịch vụ chỉ chặn lập hóa đơn mới tại chi nhánh, không ảnh hưởng gói hội viên đang hiệu lực."
          actions={
            <Button variant="outline" size="sm" onClick={refreshAll} disabled={servicesLoading}>
              <RefreshCw size={14} />
              Làm mới
            </Button>
          }
        >
          {servicesError ? (
            <ErrorState message={servicesError} onRetry={refreshAll} />
          ) : (
            <DataTable
              columns={serviceColumns}
              rows={services}
              rowKey={(r) => r.packageId}
              loading={servicesLoading && services.length === 0}
              emptyMessage="Chưa có gói dịch vụ nào."
            />
          )}
        </Card>
      )}

      {mainTab === 'trainers' && (
        <Card
          title={`Hiệu suất huấn luyện viên — Tháng ${String(trainerMonth).padStart(2, '0')}/${trainerYear}`}
          subtitle="Tổng hợp số buổi đã dạy, lịch hẹn và điểm đánh giá từ hội viên."
          actions={
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Button variant="outline" size="sm" onClick={goToPrevTrainerMonth} aria-label="Tháng trước">
                <ChevronLeft size={14} />
              </Button>
              <span className="tabular-nums" style={{ fontSize: '0.8125rem', fontWeight: 600 }}>
                {String(trainerMonth).padStart(2, '0')}/{trainerYear}
              </span>
              <Button variant="outline" size="sm" onClick={goToNextTrainerMonth} aria-label="Tháng sau">
                <ChevronRight size={14} />
              </Button>
              <Button variant="outline" size="sm" onClick={refreshAll} disabled={trainersLoading}>
                <RefreshCw size={14} />
                Làm mới
              </Button>
            </div>
          }
        >
          {trainersError ? (
            <ErrorState message={trainersError} onRetry={refreshAll} />
          ) : (
            <DataTable
              columns={trainerColumns}
              rows={trainers}
              rowKey={(r) => r.staffId}
              loading={trainersLoading && trainers.length === 0}
              emptyMessage="Chưa có huấn luyện viên tại chi nhánh."
            />
          )}
        </Card>
      )}

      {/* Trainer Work History Drawer */}
      <Drawer
        open={Boolean(selectedTrainer)}
        title={selectedTrainer ? `Lịch sử công tác: ${selectedTrainer.fullName}` : 'Lịch sử công tác'}
        onClose={closeTrainerHistory}
      >
        {selectedTrainer && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '0.875rem' }}>
            <div style={{ padding: '10px 12px', borderRadius: 'var(--fl-radius-md)', backgroundColor: 'var(--fl-bg-subtle)' }}>
              <div style={{ fontWeight: 600 }}>{selectedTrainer.fullName}</div>
              <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>
                {selectedTrainer.staffId} · {selectedTrainer.phone}
              </div>
            </div>

            {trainerHistoryLoading ? (
              <LoadingState message="Đang tải lịch sử công tác..." />
            ) : trainerHistory.length === 0 ? (
              <EmptyState title="Chưa có bản ghi lịch sử công tác" />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {trainerHistory.map((h) => (
                  <div
                    key={h.historyId}
                    style={{
                      padding: '12px',
                      border: '1px solid var(--fl-border)',
                      borderRadius: 'var(--fl-radius-md)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 600 }}>{h.branchName}</span>
                      <Badge tone={h.endDate ? 'neutral' : 'success'}>
                        {h.endDate ? 'Đã kết thúc' : 'Đang công tác'}
                      </Badge>
                    </div>
                    <div style={{ fontSize: '0.8125rem', color: 'var(--fl-text-secondary)', marginTop: '4px' }}>
                      Chức vụ: {h.roleAtBranch}
                    </div>
                    <div className="tabular-nums" style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)', marginTop: '4px' }}>
                      {formatDateTimeVn(h.startDate)} → {h.endDate ? formatDateTimeVn(h.endDate) : 'Hiện tại'}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* Member Care Detail Drawer */}
      <Drawer
        open={Boolean(selectedMember)}
        title={selectedMember ? `Thông tin hội viên: ${selectedMember.fullName}` : 'Chi tiết hội viên'}
        onClose={() => setSelectedMember(null)}
      >
        {selectedMember && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '0.875rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Mã hội viên</div>
                <div className="mono" style={{ fontWeight: 600 }}>{selectedMember.memberId}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Hạng thành viên</div>
                <Badge tone="primary">{selectedMember.tierName}</Badge>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Số điện thoại</div>
                <div className="tabular-nums" style={{ fontWeight: 600 }}>{selectedMember.phone}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Email</div>
                <div>{selectedMember.email}</div>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--fl-border)', paddingTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Gói tập hiện tại</div>
                <div style={{ fontWeight: 600 }}>{selectedMember.packageName}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Ngày hết hạn</div>
                <div className="tabular-nums">
                  {formatIsoDateVn(selectedMember.expiryDate)} (còn {selectedMember.daysRemaining} ngày)
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Lần check-in gần nhất</div>
                <div className="tabular-nums">
                  {selectedMember.lastCheckInAt ? formatDateTimeVn(selectedMember.lastCheckInAt) : 'Chưa có lượt check-in'}
                </div>
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}

export function BranchOperationsPage() {
  return (
    <BranchOperationsProvider>
      <BranchOperationsContent />
    </BranchOperationsProvider>
  );
}
