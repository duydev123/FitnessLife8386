import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  ChevronDown,
  LogOut,
  MapPin,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  UserCircle2,
} from 'lucide-react';
import { ROLE_HOME_ROUTES } from '../../config/roles';
import { useAuth } from '../../hooks/useAuth';
import { apiClient } from '../../services/apiClient';
import { ROLES, type UserRole } from '../../types/auth.types';
import { Button } from '../ui';
import { Breadcrumb } from './Breadcrumb';

interface HeaderProps {
  sidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
  onOpenMobileMenu?: () => void;
}

interface BranchOption {
  branchId: string;
  branchName: string;
  status?: string;
}

const FALLBACK_BRANCHES: readonly BranchOption[] = [
  { branchId: 'CN01', branchName: 'Chi nhánh Quận 1', status: 'Đang hoạt động' },
  { branchId: 'CN02', branchName: 'Chi nhánh Quận 3', status: 'Đang hoạt động' },
  { branchId: 'CN03', branchName: 'Chi nhánh Quận 7', status: 'Đang hoạt động' },
];

const ROLE_LABELS_VN: Record<UserRole, string> = {
  [ROLES.FRONT_DESK]: 'Lễ tân & bán hàng',
  [ROLES.PERSONAL_TRAINER]: 'Huấn luyện viên (PT)',
  [ROLES.BRANCH_MANAGER]: 'Quản lý chi nhánh',
  [ROLES.HEADQUARTERS]: 'Trụ sở chính (HQ)',
  [ROLES.MEMBER]: 'Hội viên',
  [ROLES.KIOSK]: 'Kiosk Check-in',
};

const QUICK_SWITCH_ROLES: readonly UserRole[] = [
  ROLES.FRONT_DESK,
  ROLES.PERSONAL_TRAINER,
  ROLES.BRANCH_MANAGER,
  ROLES.HEADQUARTERS,
  ROLES.MEMBER,
  ROLES.KIOSK,
];

export function Header({ sidebarCollapsed = false, onToggleSidebar, onOpenMobileMenu }: HeaderProps) {
  const { user, signInDemo, signOut } = useAuth();
  const navigate = useNavigate();

  const [branches, setBranches] = useState<readonly BranchOption[]>(FALLBACK_BRANCHES);
  const [branchMenuOpen, setBranchMenuOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [switching, setSwitching] = useState(false);

  const menuContainerRef = useRef<HTMLDivElement>(null);
  const branchesLoadedRef = useRef(false);

  useEffect(() => {
    if (!branchMenuOpen || !user?.branchId || branchesLoadedRef.current) return;
    branchesLoadedRef.current = true;
    let active = true;
    apiClient
      .get<BranchOption[]>('/branches')
      .then((res) => {
        if (active && Array.isArray(res.data) && res.data.length > 0) {
          setBranches(res.data);
        }
      })
      .catch(() => {
        branchesLoadedRef.current = false;
      });
    return () => {
      active = false;
    };
  }, [branchMenuOpen, user?.branchId]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target as Node)
      ) {
        setBranchMenuOpen(false);
        setRoleMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setBranchMenuOpen(false);
        setRoleMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const activeBranch = branches.find((b) => b.branchId === user?.branchId);
  const activeBranchLabel = user?.branchName ?? activeBranch?.branchName ?? user?.branchId ?? '';

  const handleSelectBranch = async (branchId: string) => {
    if (!user || branchId === user.branchId || switching) {
      setBranchMenuOpen(false);
      return;
    }
    setSwitching(true);
    try {
      await signInDemo(user.role, branchId);
    } finally {
      setSwitching(false);
      setBranchMenuOpen(false);
    }
  };

  const handleSelectRole = async (role: UserRole) => {
    if (!user || switching) {
      setRoleMenuOpen(false);
      return;
    }
    if (role === user.role) {
      setRoleMenuOpen(false);
      return;
    }
    setSwitching(true);
    try {
      await signInDemo(role, user.branchId ?? 'CN01');
      navigate(ROLE_HOME_ROUTES[role]);
    } finally {
      setSwitching(false);
      setRoleMenuOpen(false);
    }
  };

  const handleSignOut = () => {
    setRoleMenuOpen(false);
    signOut();
    navigate('/login');
  };

  return (
    <header
      className="fl-header-bar sticky top-0 z-40 flex items-center justify-between gap-1.5 sm:gap-3 bg-white border-b border-zinc-200 px-3 sm:px-6 w-full min-w-0 max-w-full overflow-hidden"
      style={{ height: 'var(--fl-header-height)' }}
    >
      <div className="flex items-center gap-2 min-w-0 flex-1">
        {onOpenMobileMenu && (
          <Button
            variant="ghost"
            size="sm"
            className="fl-mobile-menu-trigger"
            onClick={onOpenMobileMenu}
            aria-label="Mở menu điều hướng"
            style={{ padding: '6px' }}
          >
            <Menu size={18} aria-hidden="true" />
          </Button>
        )}
        {onToggleSidebar && (
          <Button
            variant="ghost"
            size="sm"
            className="fl-sidebar-desktop"
            onClick={onToggleSidebar}
            aria-label={sidebarCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
            aria-expanded={!sidebarCollapsed}
            style={{ padding: '6px' }}
          >
            {sidebarCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </Button>
        )}
        <Breadcrumb />
      </div>

      <div ref={menuContainerRef} className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        {/* Branch Switcher (DEV only) / Static Branch Pill (PROD) */}
        {user?.branchId && (
          import.meta.env.DEV ? (
            <div className="relative">
              <button
                type="button"
                disabled={switching}
                onClick={() => {
                  setBranchMenuOpen((prev) => !prev);
                  setRoleMenuOpen(false);
                }}
                className="inline-flex items-center gap-1 sm:gap-2 h-8 sm:h-10 px-2 sm:px-3.5 rounded-full border border-zinc-300 bg-zinc-50 hover:bg-zinc-100 hover:border-zinc-950 text-xs sm:text-sm font-semibold text-zinc-950 transition cal-shadow-btn-outline disabled:opacity-60"
                aria-haspopup="listbox"
                aria-expanded={branchMenuOpen}
              >
                <MapPin size={15} className="text-zinc-600 shrink-0" />
                <span className="hidden sm:inline max-w-[180px] truncate">{activeBranchLabel}</span>
                <span className="text-xs font-mono text-zinc-500">
                  <span className="sm:hidden">{user.branchId}</span>
                  <span className="hidden sm:inline">({user.branchId})</span>
                </span>
                <ChevronDown
                  size={15}
                  className={`text-zinc-500 transition-transform ${branchMenuOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {branchMenuOpen && (
                <div
                  role="listbox"
                  aria-label="Chọn chi nhánh"
                  className="absolute right-0 mt-2 w-72 rounded-2xl border border-zinc-300 bg-white p-1.5 z-50 cal-shadow-card"
                >
                  <div className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                    Chuyển chi nhánh làm việc
                  </div>
                  {branches.map((branch) => {
                    const isSelected = branch.branchId === user.branchId;
                    return (
                      <button
                        key={branch.branchId}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => void handleSelectBranch(branch.branchId)}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left transition ${
                          isSelected
                            ? 'bg-zinc-100 text-zinc-950 font-semibold'
                            : 'text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate">{branch.branchName}</div>
                          <div className="text-xs text-zinc-500 flex items-center gap-1.5 mt-0.5">
                            <span className="font-mono">{branch.branchId}</span>
                            {branch.status && (
                              <>
                                <span>·</span>
                                <span
                                  className={
                                    branch.status === 'Đang hoạt động'
                                      ? 'text-emerald-700 font-medium'
                                      : 'text-amber-700 font-medium'
                                  }
                                >
                                  {branch.status}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                        {isSelected && <Check size={16} className="text-zinc-950 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 sm:gap-2 h-9 sm:h-10 px-2.5 sm:px-3.5 rounded-full border border-zinc-200 bg-zinc-50 text-xs sm:text-sm font-semibold text-zinc-950">
              <MapPin size={15} className="text-zinc-600 shrink-0" />
              <span className="hidden sm:inline max-w-[180px] truncate">{activeBranchLabel}</span>
              <span className="text-xs font-mono text-zinc-500">({user.branchId})</span>
            </div>
          )
        )}

        {/* Role / Account Switcher */}
        {user && (
          <div className="relative">
            <button
              type="button"
              disabled={switching}
              onClick={() => {
                setRoleMenuOpen((prev) => !prev);
                setBranchMenuOpen(false);
              }}
              className="inline-flex items-center gap-1 sm:gap-2 h-8 sm:h-10 px-2 sm:px-3.5 rounded-full border border-zinc-300 bg-white hover:bg-zinc-100 hover:border-zinc-950 text-xs sm:text-sm font-semibold text-zinc-950 transition cal-shadow-btn-outline disabled:opacity-60 max-w-[96px] sm:max-w-none"
              aria-haspopup="menu"
              aria-expanded={roleMenuOpen}
            >
              <UserCircle2 size={16} className="text-zinc-600 shrink-0" />
              <span className="max-w-[56px] sm:max-w-[170px] truncate">{ROLE_LABELS_VN[user.role]}</span>
              <ChevronDown
                size={15}
                className={`text-zinc-500 transition-transform ${roleMenuOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {roleMenuOpen && (
              <div
                role="menu"
                aria-label="Tài khoản"
                className="absolute right-0 mt-2 w-64 rounded-2xl border border-zinc-300 bg-white p-1.5 z-50 cal-shadow-card"
              >
                {import.meta.env.DEV && (
                  <>
                    <div className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Chuyển nhanh vai trò
                    </div>
                    {QUICK_SWITCH_ROLES.map((role) => {
                      const isCurrent = role === user.role;
                      return (
                        <button
                          key={role}
                          type="button"
                          role="menuitem"
                          onClick={() => void handleSelectRole(role)}
                          className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm text-left transition ${
                            isCurrent
                              ? 'bg-zinc-100 text-zinc-950 font-semibold'
                              : 'text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950 font-medium'
                          }`}
                        >
                          <span>{ROLE_LABELS_VN[role]}</span>
                          {isCurrent && <Check size={16} className="text-zinc-950 shrink-0" />}
                        </button>
                      );
                    })}
                    <div className="my-1.5 border-t border-zinc-200" />
                  </>
                )}
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleSignOut}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold text-red-700 hover:bg-red-50 transition"
                >
                  <LogOut size={15} />
                  Đăng xuất / Đổi tài khoản
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
