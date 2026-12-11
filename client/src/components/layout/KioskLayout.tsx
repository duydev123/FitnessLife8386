import { useEffect, useState } from 'react';
import { Dumbbell, LogOut } from 'lucide-react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { checkinApi, type BranchOccupancyDto } from '../../services/checkinApi';
import { Badge, Button } from '../ui';

export function KioskLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const branchId = user?.branchId ?? 'CN01';
  const [now, setNow] = useState(() => new Date());
  const [branchMeta, setBranchMeta] = useState<BranchOccupancyDto | null>(null);
  const [loadingBranch, setLoadingBranch] = useState(true);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    void checkinApi
      .getOccupancy(branchId)
      .then((res) => {
        if (active) setBranchMeta(res.data);
      })
      .catch(() => {
        if (active) setBranchMeta(null);
      })
      .finally(() => {
        if (active) setLoadingBranch(false);
      });
    return () => {
      active = false;
    };
  }, [branchId]);

  const timeLabel = now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  const dateLabel = now.toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const openLabel = branchMeta
    ? `${branchMeta.gioMoCua.slice(0, 5)} – ${branchMeta.gioDongCua.slice(0, 5)}`
    : loadingBranch
      ? 'Đang tải...'
      : 'Chưa có dữ liệu';

  const statusTone =
    branchMeta?.trangThai === 'Đang hoạt động' || loadingBranch
      ? 'success'
      : branchMeta
        ? 'warning'
        : 'neutral';

  return (
    <div
      className="w-full max-w-[100vw] overflow-x-hidden"
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--fl-bg-canvas)',
        color: 'var(--fl-text-primary)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <header
        className="w-full px-3 py-3 sm:px-4 md:px-8 flex flex-wrap items-center justify-between gap-2 sm:gap-3 min-w-0"
        style={{
          minHeight: '72px',
          backgroundColor: 'var(--fl-sidebar-surface)',
          borderBottom: '1px solid var(--fl-border)',
        }}
      >
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: 'var(--fl-radius-md)',
              backgroundColor: 'var(--fl-primary)',
              color: 'var(--fl-on-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Dumbbell size={20} aria-hidden="true" />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontWeight: 600, fontSize: '16px', color: 'var(--fl-sidebar-ink)' }}>
              FitnessLife
            </span>
            <span style={{ fontSize: '13px', color: 'var(--fl-text-muted)' }}>Kiosk tự động</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 md:gap-6">
          <div className="hidden md:flex flex-col items-end gap-0.5">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-[15px] text-zinc-950">
                {branchMeta?.tenChiNhanh ??
                  user?.branchName ??
                  (user?.branchId ? `Chi nhánh ${user.branchId}` : 'Chi nhánh')}
              </span>
              <Badge tone={statusTone}>
                {branchMeta?.trangThai ?? (loadingBranch ? 'Đang hoạt động' : 'Không xác định')}
              </Badge>
            </div>
            <span className="text-xs text-zinc-500 tabular-nums">
              Giờ mở cửa: {openLabel}
            </span>
          </div>

          <div className="hidden sm:flex flex-col items-end md:pl-6 md:border-l md:border-zinc-200">
            <span className="tabular-nums text-lg font-bold text-zinc-950 leading-6">
              {timeLabel}
            </span>
            <span className="tabular-nums text-xs text-zinc-500">{dateLabel}</span>
          </div>

          <Button
            variant="outline"
            size="sm"
            className="shrink-0 px-2.5 sm:px-3"
            onClick={() => {
              signOut();
              navigate('/login');
            }}
          >
            <LogOut size={14} aria-hidden="true" />
            Thoát Kiosk
          </Button>
        </div>
      </header>
      <main className="flex-1 px-3 py-4 sm:p-4 md:p-8 max-w-[1280px] w-full mx-auto min-w-0 overflow-x-hidden">
        <Outlet />
      </main>
    </div>
  );
}
