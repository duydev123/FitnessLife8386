import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ScanLine, Search } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataTable,
  ErrorState,
  FormField,
  LoadingState,
  TextInput,
  type TableColumn,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import {
  checkinApi,
  type BranchOccupancyDto,
  type CheckinHistoryItemDto,
} from '../../services/checkinApi';
import { ApiClientError } from '../../types/api.types';

function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function FrontDeskCheckinPage() {
  const { user } = useAuth();
  const branchId = user?.branchId ?? 'CN01';

  const [maHoiVien, setMaHoiVien] = useState('');
  const [searchMember, setSearchMember] = useState('');
  const [activeOnly, setActiveOnly] = useState(false);

  const [occupancy, setOccupancy] = useState<BranchOccupancyDto | null>(null);
  const [history, setHistory] = useState<CheckinHistoryItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const [busyMember, setBusyMember] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [occRes, histRes] = await Promise.all([
        checkinApi.getOccupancy(branchId),
        checkinApi.getHistory({
          branchId,
          maHoiVien: searchMember.trim() || undefined,
          activeOnly,
          limit: 25,
        }),
      ]);
      setOccupancy(occRes.data);
      setHistory(histRes.data);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Không thể tải dữ liệu check-in');
    } finally {
      setLoading(false);
    }
  }, [branchId, searchMember, activeOnly]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function handleManualCheckin(e: FormEvent) {
    e.preventDefault();
    const id = maHoiVien.trim();
    if (!id) return;

    setBusyMember(id);
    setFeedback(null);
    try {
      const res = await checkinApi.checkIn({
        maHoiVien: id,
        branchId,
        cuaKiemSoat: 'Quầy lễ tân',
        thietBi: 'FrontDesk-POS',
      });
      setFeedback({ tone: 'success', text: `${res.data.message} (${res.data.maCheckIn})` });
      setMaHoiVien('');
      await loadAll();
    } catch (err) {
      setFeedback({
        tone: 'danger',
        text: err instanceof ApiClientError ? err.message : 'Không thể check-in',
      });
    } finally {
      setBusyMember(null);
    }
  }

  async function handleRowCheckout(memberId: string) {
    setBusyMember(memberId);
    setFeedback(null);
    try {
      const res = await checkinApi.checkOut({ maHoiVien: memberId, branchId });
      setFeedback({ tone: 'success', text: `${res.data.message} (${memberId})` });
      await loadAll();
    } catch (err) {
      setFeedback({
        tone: 'danger',
        text: err instanceof ApiClientError ? err.message : 'Không thể check-out',
      });
    } finally {
      setBusyMember(null);
    }
  }

  const columns: TableColumn<CheckinHistoryItemDto>[] = [
    { key: 'maHoiVien', header: 'Mã hội viên', render: (r) => <span className="mono">{r.maHoiVien}</span> },
    { key: 'hoTen', header: 'Họ và tên', render: (r) => <strong>{r.hoTen}</strong> },
    { key: 'maHang', header: 'Hạng', render: (r) => <Badge tone="neutral">{r.maHang}</Badge> },
    {
      key: 'thoiGianVao',
      header: 'Giờ vào',
      render: (r) => <span className="tabular-nums">{formatDateTime(r.thoiGianVao)}</span>,
    },
    {
      key: 'thoiGianRa',
      header: 'Giờ ra',
      render: (r) => <span className="tabular-nums">{formatDateTime(r.thoiGianRa)}</span>,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (r) =>
        r.thoiGianRa ? <Badge tone="neutral">Đã ra</Badge> : <Badge tone="success">Đang tập</Badge>,
    },
    {
      key: 'action',
      header: 'Thao tác',
      align: 'right',
      render: (r) =>
        !r.thoiGianRa ? (
          <Button
            size="sm"
            variant="outline"
            loading={busyMember === r.maHoiVien}
            onClick={() => void handleRowCheckout(r.maHoiVien)}
          >
            Check-out
          </Button>
        ) : null,
    },
  ];

  return (
    <div style={{ display: 'grid', gap: '24px' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1
            style={{
              margin: 0,
              fontSize: '24px',
              lineHeight: '32px',
              letterSpacing: '-0.5px',
              fontWeight: 600,
            }}
          >
            Check-in / Check-out tại quầy
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '14px', color: 'var(--fl-text-muted)' }}>
            Dùng chung endpoint <span className="mono">/api/v1/checkin</span> (UIDEC-08) ·{' '}
            {occupancy?.tenChiNhanh ?? `Chi nhánh ${branchId}`}
          </p>
        </div>
        {occupancy && (
          <Badge tone={occupancy.occupancyRate >= 85 ? 'warning' : 'success'}>
            Sức chứa: {occupancy.activeCount}/{occupancy.sucChua} ({occupancy.occupancyRate}%)
          </Badge>
        )}
      </header>

      <Card title="Ghi nhận check-in tại quầy">
        <form onSubmit={handleManualCheckin} style={{ display: 'flex', gap: '12px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '240px' }}>
            <FormField label="Mã hội viên" htmlFor="fd-member-id">
              <TextInput
                id="fd-member-id"
                className="mono"
                value={maHoiVien}
                onChange={(e) => setMaHoiVien(e.target.value)}
                placeholder="Nhập mã hội viên (VD: HV00001)"
              />
            </FormField>
          </div>
          <Button type="submit" loading={busyMember !== null && maHoiVien.trim() === busyMember}>
            <ScanLine size={15} aria-hidden="true" />
            Check-in tại quầy
          </Button>
        </form>
        {feedback && (
          <div style={{ marginTop: '12px' }}>
            <Badge tone={feedback.tone}>{feedback.text}</Badge>
          </div>
        )}
      </Card>

      <Card
        title="Nhật ký check-in chi nhánh"
        actions={
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Search
                size={14}
                color="var(--fl-text-muted)"
                aria-hidden="true"
                style={{ position: 'absolute', left: '10px', pointerEvents: 'none' }}
              />
              <TextInput
                aria-label="Lọc theo mã hội viên"
                value={searchMember}
                onChange={(e) => setSearchMember(e.target.value)}
                placeholder="Lọc mã hội viên..."
                style={{ width: '190px', paddingLeft: '30px' }}
              />
            </div>
            <Button
              size="sm"
              variant={activeOnly ? 'primary' : 'outline'}
              onClick={() => setActiveOnly((v) => !v)}
            >
              {activeOnly ? 'Đang lọc: Đang tập' : 'Tất cả phiên'}
            </Button>
          </div>
        }
      >
        {loading ? (
          <LoadingState message="Đang tải lịch sử check-in..." />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadAll()} />
        ) : (
          <DataTable
            columns={columns}
            rows={history}
            rowKey={(r) => r.maCheckIn}
            emptyMessage="Không có bản ghi check-in nào phù hợp."
          />
        )}
      </Card>
    </div>
  );
}
