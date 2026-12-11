import { useMemo, useState, type ReactNode } from 'react';
import { Activity, Award, CalendarClock, RefreshCw, Search, Star, Users } from 'lucide-react';
import { Badge, Button, Card, Drawer, EmptyState, ErrorState, LoadingState, Modal, Pagination } from '../../components/ui';
import { memberCareApi } from '../../features/member-care/memberCare.api';
import type { BranchService, CareMember, TrainerPerformance } from '../../features/member-care/memberCare.types';
import { useAuth } from '../../hooks/useAuth';
import { useMemberCare } from '../../features/member-care/useMemberCare';
import { ApiClientError } from '../../types/api.types';

const copy = {
  title: 'Vận hành & chăm sóc hội viên',
  description: 'Theo dõi trạng thái dịch vụ, chăm sóc hội viên và hiệu suất huấn luyện viên tại chi nhánh.',
  expiring: 'Hội viên sắp hết hạn gói',
  inactive: 'Hội viên lâu ngày chưa quay lại',
  expiringMetric: 'Hội viên sắp hết hạn',
  inactiveMetric: 'Hội viên lâu chưa quay lại',
  expiringSegment: 'Sắp hết hạn gói',
  inactiveSegment: 'Lâu ngày chưa quay lại',
  activeServices: 'Dịch vụ đang hoạt động',
  activeTrainers: 'HLV thuộc chi nhánh',
  activeServicesDetail: (branch: string) => `Tại chi nhánh ${branch}`,
  serviceScopeNote: 'Quản lý chi nhánh chỉ bật/tạm ngừng cung cấp dịch vụ tại chi nhánh, không chỉnh sửa bảng giá gốc.',
  expiringDetail: 'Cần nhắc gia hạn gói tập',
  inactiveDetail: 'Chưa check-in thời gian dài',
  trainerDetail: 'Phụ trách tại chi nhánh',
  services: 'Danh sách dịch vụ tại chi nhánh',
  trainerChart: 'So sánh số buổi hoàn thành theo huấn luyện viên',
  trainerTable: 'Bảng hiệu suất huấn luyện viên',
  searchMember: 'Tìm kiếm hội viên',
  searchPlaceholder: 'Mã hội viên, họ tên hoặc số điện thoại...',
  expiringWithin: 'Thời hạn sắp hết gói',
  inactiveFor: 'Thời gian chưa check-in',
  reportMonth: 'Kỳ thống kê',
  memberId: 'Mã hội viên',
  memberName: 'Họ và tên',
  phone: 'Số điện thoại',
  currentPlan: 'Gói tập hiện tại',
  expiryDate: 'Ngày hết hạn',
  lastCheckin: 'Check-in gần nhất',
  status: 'Trạng thái',
  actions: 'Thao tác',
  serviceId: 'Mã dịch vụ',
  serviceName: 'Tên dịch vụ',
  category: 'Loại dịch vụ',
  serviceStatus: 'Trạng thái hoạt động',
  active: 'Đang hoạt động',
  stopped: 'Tạm ngừng',
  trainer: 'Huấn luyện viên',
  totalAppointments: 'Tổng lịch hẹn',
  completed: 'Đã hoàn thành',
  cancelled: 'Đã hủy',
  hours: 'Tổng giờ huấn luyện',
  rating: 'Điểm đánh giá',
  ratingCount: 'Số lượt đánh giá',
  noMembers: 'Không có hội viên phù hợp',
  noMembersDescription: 'Thử thay đổi từ khóa tìm kiếm hoặc ngưỡng ngày lọc.',
  noServices: 'Chưa có dịch vụ nào được cấu hình cho chi nhánh.',
  noTrainers: 'Chưa có dữ liệu hiệu suất huấn luyện viên.',
  profile: 'Hồ sơ hội viên',
  trainerDetails: 'Chi tiết huấn luyện viên',
  updateService: 'Xác nhận cập nhật trạng thái dịch vụ',
  cancel: 'Hủy',
  confirm: 'Xác nhận',
  updateFailed: 'Không thể cập nhật trạng thái dịch vụ.',
  requestFailed: 'Không thể tải dữ liệu chăm sóc hội viên.',
  refresh: 'Tải lại',
  clearFilters: 'Xóa bộ lọc',
  previous: 'Trước',
  next: 'Sau',
  membersTab: 'Chăm sóc hội viên',
  servicesTab: 'Trạng thái dịch vụ',
  trainersTab: 'Hiệu suất HLV',
  expiring30: 'Trong 30 ngày tới',
  expiring14: 'Trong 14 ngày tới',
  expiring7: 'Trong 7 ngày tới',
  inactive14: 'Trên 14 ngày',
  inactive30: 'Trên 30 ngày',
  inactive60: 'Trên 60 ngày',
  noDate: 'Chưa có dữ liệu',
  memberNotCheckedIn: (days: number) => `${days} ngày chưa tập`,
  employeeId: 'Mã nhân viên',
  membershipTier: 'Hạng thành viên',
  email: 'Email',
  hoursUnit: 'giờ',
  loading: 'Đang tải dữ liệu chăm sóc...',
  pageOf: (current: number, total: number) => `Trang ${current}/${total}`,
  updating: 'Đang cập nhật...',
  refreshMembers: 'Làm mới',
  details: 'Chi tiết',
  noCheckin: 'Chưa check-in',
  chartUnitLabel: 'Đơn vị: buổi đã hoàn thành',
  serviceStopPrompt: (name: string, id: string, branch: string) => `Tạm ngừng cung cấp dịch vụ "${name}" (${id}) tại ${branch}? Hội viên sẽ không thể đặt mới dịch vụ này cho đến khi kích hoạt lại.`,
  serviceActivatePrompt: (name: string, id: string, branch: string) => `Kích hoạt lại dịch vụ "${name}" (${id}) tại ${branch}?`,
  memberRefreshed: 'Đã cập nhật danh sách chăm sóc hội viên.',
  noTrainerData: 'Chưa có dữ liệu hiệu suất huấn luyện viên.',
  completedSessions: 'Tổng số buổi đã hoàn thành',
  totalHours: 'Tổng giờ huấn luyện',
  averageRating: 'Điểm đánh giá trung bình',
  reviewCount: 'Số lượt đánh giá',
  completedUnit: 'buổi đã hoàn thành',
  hoursExplanation: 'Chỉ tính các buổi hẹn đã hoàn thành khi tổng hợp giờ huấn luyện.',
};
const PAGE_SIZE = 6;

type MemberTab = 'expiring' | 'inactive';
type CareSection = 'members' | 'services' | 'trainers';
const EMPTY_MEMBERS: CareMember[] = [];
const EMPTY_TRAINERS: TrainerPerformance[] = [];

function dateOnly(value: string | null | undefined): string {
  if (!value) return copy.noDate;
  const parsed = value.includes('T') ? new Date(value) : new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return copy.noDate;
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium' }).format(parsed);
}

function daysFromToday(value: string | null | undefined): number | null {
  if (!value) return null;
  const parsed = new Date(value.includes('T') ? value : `${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  const today = new Date();
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const targetDate = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate()).getTime();
  return Math.round((targetDate - startOfToday) / 86_400_000);
}

function maskPhone(value: string | null | undefined): string {
  if (!value) return '—';
  const digits = value.replace(/\D/g, '');
  return digits.length < 7 ? value : `${digits.slice(0, 4)} *** ${digits.slice(-3)}`;
}

function Metric({ label, value, detail, icon }: { label: string; value: string; detail: string; icon: ReactNode }) {
  return (
    <Card style={{ padding: 16, borderRadius: 'var(--fl-radius-md)', boxShadow: 'none' }}>
      <div className="flex h-full flex-col justify-between gap-2">
        <div className="flex items-center justify-between gap-2">
          <p className="m-0 text-label-sm text-muted">{label}</p>
          <span className="shrink-0 text-muted" aria-hidden="true">{icon}</span>
        </div>
        <p className="m-0 text-headline-lg font-semibold tabular-nums text-on-background">{value}</p>
        <span className="text-body-sm text-muted">{detail}</span>
      </div>
    </Card>
  );
}

function monthValue(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function MemberCarePage() {
  const { user } = useAuth();
  const [expiringWithinDays, setExpiringWithinDays] = useState(30);
  const [inactiveDays, setInactiveDays] = useState(14);
  const [month, setMonth] = useState(monthValue);
  const { lists, services, report, error, isLoading, retry } = useMemberCare(expiringWithinDays, inactiveDays, month);
  const [section, setSection] = useState<CareSection>('members');
  const [tab, setTab] = useState<MemberTab>('expiring');
  const [search, setSearch] = useState('');
  const [memberPage, setMemberPage] = useState(0);
  const [selectedMember, setSelectedMember] = useState<CareMember | null>(null);
  const [selectedTrainer, setSelectedTrainer] = useState<TrainerPerformance | null>(null);
  const [serviceTarget, setServiceTarget] = useState<BranchService | null>(null);
  const [servicePending, setServicePending] = useState(false);
  const [serviceError, setServiceError] = useState<string | null>(null);

  const members = tab === 'expiring' ? lists?.expiringMembers ?? EMPTY_MEMBERS : lists?.inactiveMembers ?? EMPTY_MEMBERS;
  const filteredMembers = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('vi');
    return members.filter((member) =>
      !query || `${member.MaHoiVien} ${member.HoTen} ${member.SDT}`.toLocaleLowerCase('vi').includes(query));
  }, [members, search]);
  const memberPageCount = Math.max(1, Math.ceil(filteredMembers.length / PAGE_SIZE));
  const currentMemberPage = Math.min(memberPage, memberPageCount - 1);
  const pageMembers = filteredMembers.slice(currentMemberPage * PAGE_SIZE, (currentMemberPage + 1) * PAGE_SIZE);

  const confirmServiceChange = async () => {
    if (!serviceTarget) return;
    setServicePending(true);
    setServiceError(null);
    try {
      await memberCareApi.setServiceStatus(serviceTarget.serviceId, serviceTarget.status !== 'Đang hoạt động');
      setServiceTarget(null);
      retry();
    } catch (requestError) {
      setServiceError(requestError instanceof ApiClientError ? requestError.message : copy.updateFailed);
    } finally {
      setServicePending(false);
    }
  };

  const trainers = report?.trainers ?? EMPTY_TRAINERS;
  const trainerSummary = useMemo(() => {
    const completed = trainers.reduce((sum, trainer) => sum + Number(trainer.completedSessions), 0);
    const hours = trainers.reduce((sum, trainer) => sum + Number(trainer.hoursWorked), 0);
    const reviews = trainers.reduce((sum, trainer) => sum + Number(trainer.ratingCount), 0);
    const weightedRating = reviews
      ? trainers.reduce((sum, trainer) => sum + Number(trainer.avgRating ?? 0) * Number(trainer.ratingCount), 0) / reviews
      : null;
    return { completed, hours, reviews, weightedRating };
  }, [trainers]);
  const maxCompleted = Math.max(1, ...trainers.map((trainer) => Number(trainer.completedSessions)));
  const branchLabel = user?.branchName ?? user?.branchId ?? '—';
  const activeServiceCount = (services ?? []).filter((service) => service.status === 'Đang hoạt động').length;

  return (
    <div className="space-y-3">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="m-0 text-display-lg-mobile font-bold tracking-tight text-on-background sm:text-display-lg break-words">{copy.title}</h1>
          <p className="mb-0 mt-2 max-w-2xl text-body-md text-muted break-words">{copy.description}</p>
        </div>
        <Button variant="outline" onClick={retry} aria-label={copy.refresh}><RefreshCw size={16} aria-hidden="true" />{copy.refresh}</Button>
      </header>

      {error ? <ErrorState message={error} onRetry={retry} /> : isLoading ? (
        <LoadingState message={copy.loading} />
      ) : (
        <>
          <section aria-label="Chỉ số vận hành chi nhánh" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label={copy.activeServices} value={`${activeServiceCount}/${services?.length ?? 0}`} detail={copy.activeServicesDetail(branchLabel)} icon={<Activity size={16} />} />
            <Metric label={copy.expiringMetric} value={(lists?.expiringMembers.length ?? 0).toLocaleString('vi-VN')} detail={copy.expiringDetail} icon={<CalendarClock size={16} />} />
            <Metric label={copy.inactiveMetric} value={(lists?.inactiveMembers.length ?? 0).toLocaleString('vi-VN')} detail={copy.inactiveDetail} icon={<Users size={16} />} />
            <Metric label={copy.activeTrainers} value={trainers.length.toLocaleString('vi-VN')} detail={copy.trainerDetail} icon={<Award size={16} />} />
          </section>

          <div className="flex flex-wrap gap-4 border-b border-border" role="tablist" aria-label="Phân hệ vận hành chi nhánh">
            <button type="button" role="tab" aria-selected={section === 'members'} onClick={() => setSection('members')} className={`border-b-2 px-1 py-3 text-body-md font-medium ${section === 'members' ? 'border-primary text-on-background' : 'border-transparent text-muted'}`}>{copy.membersTab}</button>
            <button type="button" role="tab" aria-selected={section === 'services'} onClick={() => setSection('services')} className={`border-b-2 px-1 py-3 text-body-md font-medium ${section === 'services' ? 'border-primary text-on-background' : 'border-transparent text-muted'}`}>{copy.servicesTab}</button>
            <button type="button" role="tab" aria-selected={section === 'trainers'} onClick={() => setSection('trainers')} className={`border-b-2 px-1 py-3 text-body-md font-medium ${section === 'trainers' ? 'border-primary text-on-background' : 'border-transparent text-muted'}`}>{copy.trainersTab}</button>
          </div>

          {section === 'members' && <section className="flex flex-col gap-3">
            <Card style={{ padding: 16, borderRadius: 'var(--fl-radius-md)', boxShadow: 'none' }}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex flex-wrap gap-1 rounded-md border border-border bg-surface p-1" role="group" aria-label="Phân nhóm hội viên">
                  <button type="button" aria-pressed={tab === 'expiring'} onClick={() => { setTab('expiring'); setMemberPage(0); }} className={`inline-flex items-center gap-2 rounded px-3 py-2 text-body-sm font-medium ${tab === 'expiring' ? 'border border-border bg-background text-on-background shadow-sm' : 'text-muted'}`}>
                    {copy.expiringSegment}<span className="font-mono text-label-sm tabular-nums">{lists?.expiringMembers.length ?? 0}</span>
                  </button>
                  <button type="button" aria-pressed={tab === 'inactive'} onClick={() => { setTab('inactive'); setMemberPage(0); }} className={`inline-flex items-center gap-2 rounded px-3 py-2 text-body-sm font-medium ${tab === 'inactive' ? 'border border-border bg-background text-on-background shadow-sm' : 'text-muted'}`}>
                    {copy.inactiveSegment}<span className="font-mono text-label-sm tabular-nums">{lists?.inactiveMembers.length ?? 0}</span>
                  </button>
                </div>
                <Button variant="outline" size="sm" onClick={() => { setSearch(''); setMemberPage(0); }}>{copy.clearFilters}</Button>
              </div>
              <div className="mt-4 grid grid-cols-1 items-end gap-3 md:grid-cols-12">
                <label className="grid gap-1 text-label-md text-on-surface-variant md:col-span-6">
                  <span>{copy.searchMember}</span>
                  <span className="relative">
                    <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={16} />
                    <input aria-label={copy.searchMember} className="min-h-10 w-full rounded-md border border-border bg-background pl-9 pr-3 text-body-md" placeholder={copy.searchPlaceholder} value={search} onChange={(event) => { setSearch(event.currentTarget.value); setMemberPage(0); }} />
                  </span>
                </label>
                {tab === 'expiring' ? (
                  <label className="grid gap-1 text-label-md text-on-surface-variant md:col-span-6">
                    <span>{copy.expiringWithin}</span>
                    <select aria-label={copy.expiringWithin} className="min-h-10 rounded-md border border-border bg-background px-3 text-body-md" value={expiringWithinDays} onChange={(event) => { setExpiringWithinDays(Number(event.currentTarget.value)); setMemberPage(0); }}>
                      <option value={30}>{copy.expiring30}</option><option value={14}>{copy.expiring14}</option><option value={7}>{copy.expiring7}</option>
                    </select>
                  </label>
                ) : (
                  <label className="grid gap-1 text-label-md text-on-surface-variant md:col-span-6">
                    <span>{copy.inactiveFor}</span>
                    <select aria-label={copy.inactiveFor} className="min-h-10 rounded-md border border-border bg-background px-3 text-body-md" value={inactiveDays} onChange={(event) => { setInactiveDays(Number(event.currentTarget.value)); setMemberPage(0); }}>
                      <option value={14}>{copy.inactive14}</option><option value={30}>{copy.inactive30}</option><option value={60}>{copy.inactive60}</option>
                    </select>
                  </label>
                )}
              </div>
            </Card>

            <Card style={{ padding: 0, borderRadius: 'var(--fl-radius-md)', boxShadow: 'none' }}>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
                <div className="flex items-center gap-2">
                  <h2 className="m-0 text-title-lg font-semibold text-on-background">{tab === 'expiring' ? copy.expiring : copy.inactive}</h2>
                  <Badge tone="neutral">{filteredMembers.length}</Badge>
                </div>
                <Button variant="outline" size="sm" onClick={retry}><RefreshCw size={14} aria-hidden="true" />{copy.refreshMembers}</Button>
              </div>
              {filteredMembers.length === 0 ? (
                <div className="p-6"><EmptyState title={copy.noMembers} description={copy.noMembersDescription} /></div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1120px] border-collapse text-left text-body-sm">
                    <thead><tr className="border-b border-border bg-surface text-label-md text-on-background">
                      <th className="px-3 py-3 font-medium">{copy.memberId}</th>
                      <th className="px-3 py-3 font-medium">{copy.memberName}</th>
                      <th className="px-3 py-3 font-medium">{copy.phone}</th>
                      <th className="px-3 py-3 font-medium">{copy.currentPlan}</th>
                      <th className="px-3 py-3 font-medium">{copy.expiryDate}</th>
                      <th className="px-3 py-3 font-medium">{copy.lastCheckin}</th>
                      <th className="px-3 py-3 font-medium">{copy.status}</th>
                      <th className="px-3 py-3 text-right font-medium">{copy.actions}</th>
                    </tr></thead>
                    <tbody>{pageMembers.map((member) => {
                      const daysUntilExpiry = daysFromToday(member.NgayKetThuc);
                      const daysSinceCheckin = daysFromToday(member.LanCuoiCheckIn);
                      const statusLabel = tab === 'expiring'
                        ? daysUntilExpiry === null ? copy.noDate : `Còn ${Math.max(0, daysUntilExpiry)} ngày`
                        : daysSinceCheckin === null ? copy.noCheckin : copy.memberNotCheckedIn(Math.max(0, -daysSinceCheckin));
                      return (
                        <tr key={`${member.MaHoiVien}-${member.TenGoi ?? 'none'}-${member.NgayKetThuc ?? 'none'}`} className="border-b border-border last:border-0 hover:bg-surface/70">
                          <td className="whitespace-nowrap px-3 py-3 font-mono">{member.MaHoiVien}</td>
                          <td className="whitespace-nowrap px-3 py-3 font-medium">{member.HoTen}</td>
                          <td className="whitespace-nowrap px-3 py-3 tabular-nums">{maskPhone(member.SDT)}</td>
                          <td className="px-3 py-3">{member.TenGoi ?? '—'}</td>
                          <td className="whitespace-nowrap px-3 py-3">{dateOnly(member.NgayKetThuc)}</td>
                          <td className="whitespace-nowrap px-3 py-3">{dateOnly(member.LanCuoiCheckIn)}</td>
                          <td className="whitespace-nowrap px-3 py-3"><Badge tone={tab === 'expiring' ? 'warning' : 'neutral'}>{statusLabel}</Badge></td>
                          <td className="whitespace-nowrap px-3 py-3 text-right"><Button variant="outline" size="sm" onClick={() => setSelectedMember(member)}>{copy.details}</Button></td>
                        </tr>
                      );
                    })}</tbody>
                  </table>
                </div>
              )}
              {filteredMembers.length > 0 && <div className="border-t border-border bg-surface px-4 py-3">
                <Pagination page={currentMemberPage} pageCount={memberPageCount} onPageChange={setMemberPage} labels={{
                  navigation: 'Phân trang danh sách hội viên',
                  previous: copy.previous,
                  next: copy.next,
                  pageOf: copy.pageOf,
                }} />
              </div>}
            </Card>
          </section>}

          {section === 'services' && <Card style={{ padding: 0, borderRadius: 'var(--fl-radius-md)', boxShadow: 'none' }}>
            <div className="flex flex-col gap-2 border-b border-border px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-2">
                <h2 className="m-0 text-title-lg font-semibold text-on-background">{copy.services}</h2>
                <Badge tone="neutral">{services?.length ?? 0}</Badge>
              </div>
              <p className="m-0 max-w-3xl text-body-sm text-muted">{copy.serviceScopeNote}</p>
            </div>
            {services?.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[740px] border-collapse text-left text-body-sm">
                  <thead><tr className="border-b border-border bg-surface text-label-md text-on-background">
                    <th className="px-4 py-3 font-medium">{copy.serviceId}</th><th className="px-4 py-3 font-medium">{copy.serviceName}</th><th className="px-4 py-3 font-medium">{copy.category}</th><th className="px-4 py-3 font-medium">{copy.serviceStatus}</th><th className="px-4 py-3 text-right font-medium">{copy.actions}</th>
                  </tr></thead>
                  <tbody>{services.map((service) => (
                    <tr key={service.serviceId} className="border-b border-border last:border-0">
                      <td className="px-4 py-3 font-mono">{service.serviceId}</td><td className="px-4 py-3 font-medium">{service.serviceName}</td><td className="px-4 py-3">{service.category}</td><td className="px-4 py-3"><Badge tone={service.status === 'Đang hoạt động' ? 'success' : 'danger'}>{service.status}</Badge></td>
                      <td className="px-4 py-3 text-right"><Button variant="outline" size="sm" onClick={() => { setServiceTarget(service); setServiceError(null); }}>{service.status === 'Đang hoạt động' ? 'Tạm ngừng' : 'Kích hoạt lại'}</Button></td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            ) : <div className="p-6"><EmptyState title={copy.noServices} /></div>}
          </Card>}

          {section === 'trainers' && <section className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-label-md text-muted">
                <span>{copy.reportMonth}:</span>
                <input aria-label={copy.reportMonth} type="month" className="min-h-10 rounded-md border border-border bg-background px-3 text-body-md text-on-background" value={month} onChange={(event) => setMonth(event.currentTarget.value || monthValue())} />
              </label>
              <p className="m-0 text-body-sm text-muted">{copy.hoursExplanation}</p>
            </div>
            <section aria-label="Tổng quan hiệu suất huấn luyện viên" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Metric label={copy.completedSessions} value={trainerSummary.completed.toLocaleString('vi-VN')} detail={month} icon={<Activity size={16} />} />
              <Metric label={copy.totalHours} value={`${trainerSummary.hours.toLocaleString('vi-VN')} ${copy.hoursUnit}`} detail={copy.hoursExplanation} icon={<CalendarClock size={16} />} />
              <Metric label={copy.averageRating} value={trainerSummary.weightedRating === null ? '—' : `${trainerSummary.weightedRating.toFixed(1)} / 5`} detail={copy.reviewCount} icon={<Star size={16} />} />
              <Metric label={copy.reviewCount} value={trainerSummary.reviews.toLocaleString('vi-VN')} detail={month} icon={<Users size={16} />} />
            </section>
            <Card title={copy.trainerChart} style={{ padding: 16, borderRadius: 'var(--fl-radius-md)', boxShadow: 'none' }}>
              {trainers.length ? (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-body-sm text-muted">{month}</span>
                    <span className="text-body-sm text-muted">{copy.chartUnitLabel}</span>
                  </div>
                  {trainers.slice(0, 6).map((trainer) => {
                    const completed = Number(trainer.completedSessions);
                    return (
                      <div key={trainer.ptId} className="grid grid-cols-12 items-center gap-3">
                        <span className="col-span-4 truncate text-body-sm text-on-background sm:col-span-3">{trainer.ptName}</span>
                        <div className="col-span-6 h-3 overflow-hidden rounded-full bg-surface sm:col-span-7" role="img" aria-label={`${trainer.ptName}: ${completed} ${copy.completedUnit}`}>
                          <div className="h-full rounded-full bg-primary" style={{ width: `${Math.round((completed / maxCompleted) * 100)}%` }} />
                        </div>
                        <span className="col-span-2 text-right font-medium tabular-nums text-on-background">{completed}</span>
                      </div>
                    );
                  })}
                </div>
              ) : <EmptyState title={copy.noTrainerData} />}
            </Card>
            <Card style={{ padding: 0, borderRadius: 'var(--fl-radius-md)', boxShadow: 'none' }}>
              <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
                <h2 className="m-0 text-title-lg font-semibold text-on-background">{copy.trainerTable}</h2>
                <Badge tone="neutral">{trainers.length}</Badge>
              </div>
              {trainers.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1040px] border-collapse text-left text-body-sm">
                    <thead><tr className="border-b border-border bg-surface text-label-md text-on-background">
                      <th className="px-4 py-3 font-medium">{copy.trainer}</th><th className="px-4 py-3 text-right font-medium">{copy.totalAppointments}</th><th className="px-4 py-3 text-right font-medium">{copy.completed}</th><th className="px-4 py-3 text-right font-medium">{copy.cancelled}</th><th className="px-4 py-3 text-right font-medium">{copy.hours}</th><th className="px-4 py-3 text-right font-medium">{copy.rating}</th><th className="px-4 py-3 text-right font-medium">{copy.ratingCount}</th><th className="px-4 py-3 text-right font-medium">{copy.actions}</th>
                    </tr></thead>
                    <tbody>{trainers.map((trainer) => (
                      <tr key={trainer.ptId} className="border-b border-border last:border-0">
                        <td className="whitespace-nowrap px-4 py-3 font-medium">{trainer.ptName}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{Number(trainer.totalSessions).toLocaleString('vi-VN')}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{Number(trainer.completedSessions).toLocaleString('vi-VN')}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{Number(trainer.cancelledSessions).toLocaleString('vi-VN')}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{Number(trainer.hoursWorked).toLocaleString('vi-VN')} {copy.hoursUnit}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{trainer.avgRating === null ? '—' : Number(trainer.avgRating).toFixed(1)} / 5</td>
                        <td className="px-4 py-3 text-right tabular-nums">{Number(trainer.ratingCount).toLocaleString('vi-VN')}</td>
                        <td className="px-4 py-3 text-right"><Button variant="outline" size="sm" onClick={() => setSelectedTrainer(trainer)}>{copy.details}</Button></td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              ) : <div className="p-6"><EmptyState title={copy.noTrainerData} /></div>}
            </Card>
          </section>}
        </>
      )}

      <Drawer open={selectedMember !== null} title={copy.profile} onClose={() => setSelectedMember(null)}>
        {selectedMember && (
          <dl className="grid grid-cols-2 gap-4 text-body-sm">
            <div className="col-span-2"><dt className="text-muted">{copy.memberName}</dt><dd className="mb-0 mt-1 text-headline-sm font-semibold">{selectedMember.HoTen}</dd></div>
            <div><dt className="text-muted">{copy.memberId}</dt><dd className="mb-0 mt-1 font-mono">{selectedMember.MaHoiVien}</dd></div>
            <div><dt className="text-muted">{copy.membershipTier}</dt><dd className="mb-0 mt-1 font-medium">{selectedMember.TenHang}</dd></div>
            <div className="col-span-2"><dt className="text-muted">{copy.currentPlan}</dt><dd className="mb-0 mt-1">{selectedMember.TenGoi ?? '—'}</dd></div>
            <div><dt className="text-muted">{copy.expiryDate}</dt><dd className="mb-0 mt-1">{dateOnly(selectedMember.NgayKetThuc)}</dd></div>
            <div className="col-span-2"><dt className="text-muted">{copy.lastCheckin}</dt><dd className="mb-0 mt-1">{dateOnly(selectedMember.LanCuoiCheckIn)} · {branchLabel}</dd></div>
            <div><dt className="text-muted">{copy.phone}</dt><dd className="mb-0 mt-1"><a href={`tel:${selectedMember.SDT}`}>{selectedMember.SDT}</a></dd></div>
            <div className="col-span-2"><dt className="text-muted">{copy.email}</dt><dd className="mb-0 mt-1">{selectedMember.Email}</dd></div>
          </dl>
        )}
      </Drawer>

      <Drawer open={selectedTrainer !== null} title={copy.trainerDetails} onClose={() => setSelectedTrainer(null)}>
        {selectedTrainer && (
          <dl className="grid grid-cols-2 gap-4 text-body-sm">
            <div className="col-span-2"><dt className="text-muted">{copy.trainer}</dt><dd className="mb-0 mt-1 text-headline-sm font-semibold">{selectedTrainer.ptName}</dd></div>
            <div><dt className="text-muted">{copy.employeeId}</dt><dd className="mb-0 mt-1 font-mono">{selectedTrainer.ptId}</dd></div>
            <div><dt className="text-muted">{copy.reportMonth}</dt><dd className="mb-0 mt-1">{month}</dd></div>
            <div><dt className="text-muted">{copy.totalAppointments}</dt><dd className="mb-0 mt-1">{selectedTrainer.totalSessions}</dd></div>
            <div><dt className="text-muted">{copy.completed}</dt><dd className="mb-0 mt-1">{selectedTrainer.completedSessions}</dd></div>
            <div><dt className="text-muted">{copy.cancelled}</dt><dd className="mb-0 mt-1">{selectedTrainer.cancelledSessions}</dd></div>
            <div><dt className="text-muted">{copy.hours}</dt><dd className="mb-0 mt-1">{selectedTrainer.hoursWorked} {copy.hoursUnit}</dd></div>
            <div><dt className="text-muted">{copy.rating}</dt><dd className="mb-0 mt-1">{selectedTrainer.avgRating === null ? '—' : Number(selectedTrainer.avgRating).toFixed(2)}</dd></div>
            <div><dt className="text-muted">{copy.ratingCount}</dt><dd className="mb-0 mt-1">{selectedTrainer.ratingCount}</dd></div>
          </dl>
        )}
      </Drawer>

      <Modal open={serviceTarget !== null} title={copy.updateService} onClose={() => { if (!servicePending) { setServiceTarget(null); setServiceError(null); } }}>
        <div className="space-y-4">
          <p className="m-0 text-body-md text-muted">
            {serviceTarget && serviceTarget.status === 'Đang hoạt động'
              ? copy.serviceStopPrompt(serviceTarget.serviceName, serviceTarget.serviceId, branchLabel)
              : serviceTarget && copy.serviceActivatePrompt(serviceTarget.serviceName, serviceTarget.serviceId, branchLabel)}
          </p>
          {serviceError && <p role="alert" className="m-0 text-body-sm text-destructive">{serviceError}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="outline" disabled={servicePending} onClick={() => setServiceTarget(null)}>{copy.cancel}</Button>
            <Button loading={servicePending} loadingLabel={copy.updating} onClick={confirmServiceChange}>{copy.confirm}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
