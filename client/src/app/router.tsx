import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { KioskLayout } from '../components/layout/KioskLayout';
import { ROLE_HOME_ROUTES } from '../config/roles';
import { useAuth } from '../hooks/useAuth';
import { FrontDeskMembersPage } from '../features/front-desk/members/FrontDeskMembersPage';
import { FrontDeskPosPage } from '../features/front-desk/pos/FrontDeskPosPage';
import { FrontDeskPtPage } from '../features/front-desk/pt-appointments/FrontDeskPtPage';
import { TrainerAppointmentsPage } from '../features/trainer/appointments/TrainerAppointmentsPage';
import { TrainerRatingsPage } from '../features/trainer/ratings/TrainerRatingsPage';
import { TrainerSchedulePage } from '../features/trainer/schedule/TrainerSchedulePage';
import { CompleteProfilePage } from '../pages/auth/CompleteProfilePage';
import { LoginPage } from '../pages/auth/LoginPage';
import { NotFoundPage, UnauthorizedPage } from '../pages/errors/ErrorPages';
import { BranchDashboardPage } from '../pages/branch-manager/BranchDashboardPage';
import { BranchInvoicesPage } from '../pages/branch-manager/BranchInvoicesPage';
import { BranchInventoryPage } from '../pages/branch-manager/BranchInventoryPage';
import { MemberCarePage } from '../pages/branch-manager/MemberCarePage';
import { HqCatalogPage } from '../pages/headquarters/HqCatalogPage';
import { HqHrTransfersPage } from '../pages/headquarters/HqHrTransfersPage';
import { HqOverviewPage } from '../pages/headquarters/HqOverviewPage';
import { HqPayrollPage } from '../pages/headquarters/HqPayrollPage';
import { KioskCheckinPage } from '../pages/kiosk/KioskCheckinPage';
import { MemberCheckoutPage } from '../pages/member/MemberCheckoutPage';
import { MemberHistoryReviewsPage } from '../pages/member/MemberHistoryReviewsPage';
import { MemberInvoiceDetailPage } from '../pages/member/MemberInvoiceDetailPage';
import { MemberInvoicesPage } from '../pages/member/MemberInvoicesPage';
import { MemberMembershipsPage } from '../pages/member/MemberMembershipsPage';
import { MemberMockPaymentPage } from '../pages/member/MemberMockPaymentPage';
import { MemberOverviewPage } from '../pages/member/MemberOverviewPage';
import { MemberPaymentResultPage } from '../pages/member/MemberPaymentResultPage';
import { MemberPtBookingPage } from '../pages/member/MemberPtBookingPage';
import { MemberStorePage } from '../pages/member/MemberStorePage';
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
        <Route path="/complete-profile" element={<CompleteProfilePage />} />
        <Route path="/member/payment/:maHoaDon" element={<MemberMockPaymentPage />} />
        <Route element={<DashboardLayout />}>
          <Route path="/member" element={<MemberOverviewPage />} />
          <Route path="/member/memberships" element={<MemberMembershipsPage />} />
          <Route path="/member/plans" element={<MemberStorePage />} />
          <Route path="/member/checkout" element={<MemberCheckoutPage />} />
          <Route path="/member/payment/:maHoaDon/result" element={<MemberPaymentResultPage />} />
          <Route path="/member/invoices" element={<MemberInvoicesPage />} />
          <Route path="/member/invoices/:maHoaDon" element={<MemberInvoiceDetailPage />} />
          <Route path="/member/pt-booking" element={<MemberPtBookingPage />} />
          <Route path="/member/history" element={<MemberHistoryReviewsPage />} />
        </Route>
      </Route>

      {/* Front Desk / Sales */}
      <Route element={<RequireRole allowed={[ROLES.FRONT_DESK]} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/front-desk" element={<FrontDeskMembersPage />} />
          <Route path="/front-desk/members" element={<FrontDeskMembersPage />} />
          <Route path="/front-desk/pos" element={<FrontDeskPosPage />} />
          <Route path="/front-desk/pt-appointments" element={<FrontDeskPtPage />} />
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
          <Route path="/trainer" element={<TrainerAppointmentsPage />} />
          <Route path="/trainer/schedule" element={<TrainerSchedulePage />} />
          <Route path="/trainer/sessions" element={<TrainerRatingsPage />} />
        </Route>
      </Route>

      {/* Branch Manager */}
      <Route element={<RequireRole allowed={[ROLES.BRANCH_MANAGER]} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/branch-manager" element={<BranchDashboardPage />} />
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
          <Route path="/branch-manager/inventory" element={<BranchInventoryPage />} />
          <Route path="/branch-manager/invoices" element={<BranchInvoicesPage />} />
          <Route path="/branch-manager/member-care" element={<MemberCarePage />} />
        </Route>
      </Route>

      {/* Headquarters */}
      <Route element={<RequireRole allowed={[ROLES.HEADQUARTERS]} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/hq" element={<HqOverviewPage />} />
          <Route path="/hq/catalog" element={<HqCatalogPage />} />
          <Route path="/hq/hr-transfers" element={<HqHrTransfersPage />} />
          <Route path="/hq/operations" element={<HqHrTransfersPage />} />
          <Route path="/hq/payroll" element={<HqPayrollPage />} />
        </Route>
      </Route>

      {/* Kiosk */}
      <Route element={<RequireRole allowed={[ROLES.KIOSK]} />}>
        <Route element={<KioskLayout />}>
          <Route path="/kiosk" element={<KioskCheckinPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
