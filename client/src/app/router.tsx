import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { KioskLayout } from '../components/layout/KioskLayout';
import { ROLE_HOME_ROUTES } from '../config/roles';
import { useAuth } from '../hooks/useAuth';
import { LoginPage } from '../pages/auth/LoginPage';
import { NotFoundPage, UnauthorizedPage } from '../pages/errors/ErrorPages';
import { ScaffoldPage } from '../pages/shared/ScaffoldPage';
import { ROLES, type UserRole } from '../types/auth.types';

function RequireRole({ allowed }: { allowed: readonly UserRole[] }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!allowed.includes(user.role)) return <Navigate to="/unauthorized" replace />;
  return <Outlet />;
}

function HomeRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={ROLE_HOME_ROUTES[user.role]} replace />;
}

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      {/* Member */}
      <Route element={<RequireRole allowed={[ROLES.MEMBER]} />}>
        <Route element={<DashboardLayout />}>
          <Route
            path="/member"
            element={
              <ScaffoldPage
                title="Member Dashboard"
                roleLabel="Member"
                tables={['HOI_VIEN', 'HANG_HOI_VIEN', 'DANG_KY_GOI']}
                description="Membership tier, points, annual spending, and active packages."
              />
            }
          />
          <Route
            path="/member/plans"
            element={
              <ScaffoldPage
                title="Membership Plans"
                roleLabel="Member"
                tables={['GOI_DICH_VU', 'HOA_DON', 'CHI_TIET_DICH_VU']}
                description="Browse and purchase gym, yoga, PT, and spa packages."
              />
            }
          />
          <Route
            path="/member/pt-booking"
            element={
              <ScaffoldPage
                title="PT Booking"
                roleLabel="Member"
                tables={['LICH_LAM_VIEC_PT', 'LICH_HEN_PT']}
                description="Schedule 1-1 sessions with branch personal trainers."
              />
            }
          />
          <Route
            path="/member/history"
            element={
              <ScaffoldPage
                title="Check-in & Invoice History"
                roleLabel="Member"
                tables={['CHECK_IN', 'HOA_DON']}
                description="Review gym visits and payment receipts."
              />
            }
          />
        </Route>
      </Route>

      {/* Front Desk / Sales */}
      <Route element={<RequireRole allowed={[ROLES.FRONT_DESK]} />}>
        <Route element={<DashboardLayout />}>
          <Route
            path="/front-desk"
            element={
              <ScaffoldPage
                title="Reception Overview"
                roleLabel="Front Desk / Sales"
                tables={['CHECK_IN', 'CHI_NHANH', 'DANG_KY_GOI']}
                description="Live branch occupancy and daily reception queue."
              />
            }
          />
          <Route
            path="/front-desk/members"
            element={
              <ScaffoldPage
                title="Member Registration & Lookup"
                roleLabel="Front Desk / Sales"
                tables={['HOI_VIEN', 'HANG_HOI_VIEN']}
                description="Register new members and look up tier/contact details."
              />
            }
          />
          <Route
            path="/front-desk/pos"
            element={
              <ScaffoldPage
                title="POS Checkout"
                roleLabel="Front Desk / Sales"
                tables={['HOA_DON', 'CHI_TIET_DICH_VU', 'CHI_TIET_SAN_PHAM', 'TON_KHO']}
                description="Create offline invoices for service packages and retail products."
              />
            }
          />
          <Route
            path="/front-desk/checkin"
            element={
              <ScaffoldPage
                title="Manual Check-in / Check-out"
                roleLabel="Front Desk / Sales"
                tables={['CHECK_IN', 'DANG_KY_GOI']}
                description="Verify active packages and record member entry/exit."
              />
            }
          />
        </Route>
      </Route>

      {/* Personal Trainer */}
      <Route element={<RequireRole allowed={[ROLES.PERSONAL_TRAINER]} />}>
        <Route element={<DashboardLayout />}>
          <Route
            path="/trainer"
            element={
              <ScaffoldPage
                title="PT Dashboard"
                roleLabel="Personal Trainer"
                tables={['LICH_HEN_PT', 'NHAN_VIEN']}
                description="Today's assigned 1-1 training sessions."
              />
            }
          />
          <Route
            path="/trainer/schedule"
            element={
              <ScaffoldPage
                title="Weekly Working Schedule"
                roleLabel="Personal Trainer"
                tables={['LICH_LAM_VIEC_PT']}
                description="Configure weekly availability shifts (ThuTrongTuan 2-8)."
              />
            }
          />
          <Route
            path="/trainer/sessions"
            element={
              <ScaffoldPage
                title="Sessions & Member Ratings"
                roleLabel="Personal Trainer"
                tables={['LICH_HEN_PT']}
                description="Completed sessions and 1-5 star member feedback."
              />
            }
          />
        </Route>
      </Route>

      {/* Branch Manager */}
      <Route element={<RequireRole allowed={[ROLES.BRANCH_MANAGER]} />}>
        <Route element={<DashboardLayout />}>
          <Route
            path="/branch-manager"
            element={
              <ScaffoldPage
                title="Branch KPIs & Revenue"
                roleLabel="Branch Manager"
                tables={['HOA_DON', 'CHECK_IN', 'mv_doanh_thu_thang_chinhanh']}
                description="Branch monthly revenue, check-in traffic, and occupancy."
              />
            }
          />
          <Route
            path="/branch-manager/staff"
            element={
              <ScaffoldPage
                title="Branch Staff & Work History"
                roleLabel="Branch Manager"
                tables={['NHAN_VIEN', 'LICH_SU_CONG_TAC']}
                description="Manage branch trainers, receptionists, and assignment history."
              />
            }
          />
          <Route
            path="/branch-manager/inventory"
            element={
              <ScaffoldPage
                title="Branch Inventory & Transfers"
                roleLabel="Branch Manager"
                tables={['TON_KHO', 'PHIEU_CHUYEN_KHO', 'CHI_TIET_PHIEU_CHUYEN_KHO']}
                description="Monitor branch stock levels and inter-branch transfer slips."
              />
            }
          />
          <Route
            path="/branch-manager/invoices"
            element={
              <ScaffoldPage
                title="Branch Invoices"
                roleLabel="Branch Manager"
                tables={['HOA_DON']}
                description="Audit branch invoices and handle cancellations with reason."
              />
            }
          />
        </Route>
      </Route>

      {/* Headquarters */}
      <Route element={<RequireRole allowed={[ROLES.HEADQUARTERS]} />}>
        <Route element={<DashboardLayout />}>
          <Route
            path="/hq"
            element={
              <ScaffoldPage
                title="HQ Executive Dashboard"
                roleLabel="Headquarters"
                tables={['CHI_NHANH', 'mv_doanh_thu_thang_chinhanh', 'mv_thong_ke_checkin_thang']}
                description="Cross-branch revenue and check-in performance."
              />
            }
          />
          <Route
            path="/hq/catalog"
            element={
              <ScaffoldPage
                title="Branches & Global Catalog"
                roleLabel="Headquarters"
                tables={['CHI_NHANH', 'GOI_DICH_VU', 'SAN_PHAM', 'HANG_HOI_VIEN']}
                description="Manage branches, service packages, products, and membership tiers."
              />
            }
          />
          <Route
            path="/hq/operations"
            element={
              <ScaffoldPage
                title="Cross-Branch Operations Audit"
                roleLabel="Headquarters"
                tables={['PHIEU_CHUYEN_KHO', 'LICH_SU_CONG_TAC']}
                description="Review inter-branch transfers and staff mobility."
              />
            }
          />
        </Route>
      </Route>

      {/* Kiosk */}
      <Route element={<RequireRole allowed={[ROLES.KIOSK]} />}>
        <Route element={<KioskLayout />}>
          <Route
            path="/kiosk"
            element={
              <ScaffoldPage
                title="Self-Service Check-in Terminal"
                roleLabel="Kiosk"
                tables={['CHECK_IN', 'HOI_VIEN', 'DANG_KY_GOI', 'CHI_NHANH']}
                description="Fast member check-in / check-out terminal (< 50 ms target)."
              />
            }
          />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
