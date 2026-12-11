import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  Building2,
  Edit3,
  Lock,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataTable,
  Drawer,
  ErrorState,
  FormField,
  LoadingState,
  Modal,
  Pagination,
  Select,
  TextInput,
  type TableColumn,
} from '../../components/ui';
import { hqApi } from '../../features/hq/hq.api';
import type {
  HqBranchCatalogItem,
  HqCatalogSummary,
  HqMembershipTierItem,
  HqPackageCatalogItem,
  HqProductCatalogItem,
} from '../../features/hq/hq.types';
import { ApiClientError } from '../../types/api.types';
import { formatVnd } from '../../utils/formatters';

type CatalogTab = 'branches' | 'packages' | 'products' | 'tiers';

const PAGE_SIZE = 8;

const PAGINATION_LABELS = {
  navigation: 'Phân trang danh mục',
  previous: 'Trước',
  next: 'Sau',
  pageOf: (p: number, total: number) => `Trang ${p}/${total}`,
};

export function HqCatalogPage() {
  const [tab, setTab] = useState<CatalogTab>('branches');
  const [summary, setSummary] = useState<HqCatalogSummary | null>(null);

  // Filters
  const [branchSearch, setBranchSearch] = useState('');
  const [branchStatus, setBranchStatus] = useState('all');
  const [branchSort, setBranchSort] = useState<'code' | 'name' | 'capacity_desc'>('code');
  const [branchPage, setBranchPage] = useState(0);

  const [pkgSearch, setPkgSearch] = useState('');
  const [pkgCategory, setPkgCategory] = useState('all');
  const [pkgSort, setPkgSort] = useState<'code' | 'price_asc' | 'price_desc'>('code');
  const [pkgPage, setPkgPage] = useState(0);

  const [prodSearch, setProdSearch] = useState('');
  const [prodType, setProdType] = useState('all');
  const [prodSort, setProdSort] = useState<'code' | 'price_asc' | 'price_desc'>('code');
  const [prodPage, setProdPage] = useState(0);

  // Lists
  const [branches, setBranches] = useState<HqBranchCatalogItem[]>([]);
  const [branchTotalPages, setBranchTotalPages] = useState(1);
  const [packages, setPackages] = useState<HqPackageCatalogItem[]>([]);
  const [pkgTotalPages, setPkgTotalPages] = useState(1);
  const [products, setProducts] = useState<HqProductCatalogItem[]>([]);
  const [prodTotalPages, setProdTotalPages] = useState(1);
  const [tiers, setTiers] = useState<HqMembershipTierItem[]>([]);

  const [loadedKey, setLoadedKey] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const requestKey = [
    tab,
    branchSearch,
    branchStatus,
    branchSort,
    branchPage,
    pkgSearch,
    pkgCategory,
    pkgSort,
    pkgPage,
    prodSearch,
    prodType,
    prodSort,
    prodPage,
    reloadNonce,
  ].join('|');
  const loading = loadedKey !== requestKey;

  // Drawer & Form state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Branch form
  const [brForm, setBrForm] = useState({
    branchId: '',
    branchName: '',
    status: 'Đang hoạt động',
    address: '',
    phone: '',
    openTime: '06:00',
    closeTime: '22:00',
    capacity: '200',
  });

  // Package form
  const [pkgForm, setPkgForm] = useState({
    packageId: '',
    packageName: '',
    category: 'Gym' as 'Gym' | 'Yoga' | 'PT 1-1' | 'Spa',
    durationDays: '30',
    ptSessions: '',
    unitPrice: '500000',
  });

  // Product form
  const [prodForm, setProdForm] = useState({
    productId: '',
    productName: '',
    productType: 'Thực phẩm bổ sung',
    unitPrice: '150000',
  });

  // Tier form (UIDEC-04: pointsPolicy is strictly read-only)
  const [tierForm, setTierForm] = useState({
    tierName: '',
    spendThreshold: '0',
    discountPercent: '0',
    pointsPolicy: '100.000 VNĐ = 1 điểm (tính tự động khi thanh toán hóa đơn)',
  });

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<{
    tab: 'branches' | 'packages' | 'products';
    id: string;
    name: string;
    referenced: boolean;
  } | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    hqApi
      .getCatalogSummary(controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) setSummary(res);
      })
      .catch(() => {
        /* summary error handled in main table fetch */
      });
    return () => controller.abort();
  }, [reloadNonce]);

  useEffect(() => {
    const controller = new AbortController();

    const load = async () => {
      if (tab === 'branches') {
        const res = await hqApi.listBranches({
          search: branchSearch,
          status: branchStatus,
          sort: branchSort,
          page: branchPage + 1,
          pageSize: PAGE_SIZE,
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setBranches(res.items);
          setBranchTotalPages(res.totalPages);
        }
      } else if (tab === 'packages') {
        const res = await hqApi.listPackages({
          search: pkgSearch,
          category: pkgCategory,
          sort: pkgSort,
          page: pkgPage + 1,
          pageSize: PAGE_SIZE,
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setPackages(res.items);
          setPkgTotalPages(res.totalPages);
        }
      } else if (tab === 'products') {
        const res = await hqApi.listProducts({
          search: prodSearch,
          productType: prodType,
          sort: prodSort,
          page: prodPage + 1,
          pageSize: PAGE_SIZE,
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setProducts(res.items);
          setProdTotalPages(res.totalPages);
        }
      } else {
        const res = await hqApi.listTiers(controller.signal);
        if (!controller.signal.aborted) {
          setTiers(res);
        }
      }
    };

    load()
      .then(() => {
        if (!controller.signal.aborted) {
          setError(null);
          setLoadedKey(requestKey);
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof ApiClientError ? err.message : 'Không thể tải dữ liệu danh mục hệ thống.',
        );
        setLoadedKey(requestKey);
      });

    return () => controller.abort();
  }, [
    tab,
    branchSearch,
    branchStatus,
    branchSort,
    branchPage,
    pkgSearch,
    pkgCategory,
    pkgSort,
    pkgPage,
    prodSearch,
    prodType,
    prodSort,
    prodPage,
    reloadNonce,
    requestKey,
  ]);

  const openCreateDrawer = useCallback(() => {
    setEditingId(null);
    setFormError(null);
    if (tab === 'branches') {
      setBrForm({
        branchId: '',
        branchName: '',
        status: 'Đang hoạt động',
        address: '',
        phone: '',
        openTime: '06:00',
        closeTime: '22:00',
        capacity: '200',
      });
    } else if (tab === 'packages') {
      setPkgForm({
        packageId: '',
        packageName: '',
        category: 'Gym',
        durationDays: '30',
        ptSessions: '',
        unitPrice: '500000',
      });
    } else if (tab === 'products') {
      setProdForm({
        productId: '',
        productName: '',
        productType: 'Thực phẩm bổ sung',
        unitPrice: '150000',
      });
    }
    setDrawerOpen(true);
  }, [tab]);

  const openEditBranch = useCallback((row: HqBranchCatalogItem) => {
    setEditingId(row.branchId);
    setFormError(null);
    setBrForm({
      branchId: row.branchId,
      branchName: row.branchName,
      status: row.status,
      address: row.address,
      phone: row.phone,
      openTime: row.openTime,
      closeTime: row.closeTime,
      capacity: String(row.capacity),
    });
    setDrawerOpen(true);
  }, []);

  const openEditPackage = useCallback((row: HqPackageCatalogItem) => {
    setEditingId(row.packageId);
    setFormError(null);
    setPkgForm({
      packageId: row.packageId,
      packageName: row.packageName,
      category: (row.category as 'Gym' | 'Yoga' | 'PT 1-1' | 'Spa') ?? 'Gym',
      durationDays: row.durationDays !== null ? String(row.durationDays) : '',
      ptSessions: row.ptSessions !== null ? String(row.ptSessions) : '',
      unitPrice: String(row.unitPrice),
    });
    setDrawerOpen(true);
  }, []);

  const openEditProduct = useCallback((row: HqProductCatalogItem) => {
    setEditingId(row.productId);
    setFormError(null);
    setProdForm({
      productId: row.productId,
      productName: row.productName,
      productType: row.productType,
      unitPrice: String(row.unitPrice),
    });
    setDrawerOpen(true);
  }, []);

  const openEditTier = useCallback((row: HqMembershipTierItem) => {
    setEditingId(row.tierId);
    setFormError(null);
    setTierForm({
      tierName: row.tierName,
      spendThreshold: String(row.spendThreshold),
      discountPercent: String(row.discountPercent),
      pointsPolicy: row.pointsPolicy,
    });
    setDrawerOpen(true);
  }, []);

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      if (tab === 'branches') {
        const payload = {
          ...(editingId ? {} : brForm.branchId.trim() ? { branchId: brForm.branchId.trim() } : {}),
          branchName: brForm.branchName.trim(),
          status: brForm.status,
          address: brForm.address.trim(),
          phone: brForm.phone.trim(),
          openTime: brForm.openTime,
          closeTime: brForm.closeTime,
          capacity: Number(brForm.capacity),
        };
        if (editingId) {
          await hqApi.updateBranch(editingId, payload);
        } else {
          await hqApi.createBranch(payload);
        }
      } else if (tab === 'packages') {
        const durationDays = pkgForm.durationDays.trim() ? Number(pkgForm.durationDays) : null;
        const ptSessions =
          pkgForm.category === 'PT 1-1' && pkgForm.ptSessions.trim()
            ? Number(pkgForm.ptSessions)
            : null;
        if (pkgForm.category === 'PT 1-1' && (!ptSessions || ptSessions <= 0)) {
          setFormError('Gói PT 1-1 bắt buộc phải nhập Số buổi PT lớn hơn 0.');
          setSubmitting(false);
          return;
        }
        if (editingId) {
          await hqApi.updatePackage(editingId, {
            packageName: pkgForm.packageName.trim(),
            durationDays,
            ptSessions,
            unitPrice: Number(pkgForm.unitPrice),
          });
        } else {
          await hqApi.createPackage({
            ...(pkgForm.packageId.trim() ? { packageId: pkgForm.packageId.trim() } : {}),
            packageName: pkgForm.packageName.trim(),
            category: pkgForm.category,
            durationDays,
            ptSessions,
            unitPrice: Number(pkgForm.unitPrice),
          });
        }
      } else if (tab === 'products') {
        if (editingId) {
          await hqApi.updateProduct(editingId, {
            productName: prodForm.productName.trim(),
            productType: prodForm.productType,
            unitPrice: Number(prodForm.unitPrice),
          });
        } else {
          await hqApi.createProduct({
            ...(prodForm.productId.trim() ? { productId: prodForm.productId.trim() } : {}),
            productName: prodForm.productName.trim(),
            productType: prodForm.productType,
            unitPrice: Number(prodForm.unitPrice),
          });
        }
      } else if (tab === 'tiers' && editingId) {
        await hqApi.updateTier(editingId, {
          spendThreshold: Number(tierForm.spendThreshold),
          discountPercent: Number(tierForm.discountPercent),
        });
      }
      setDrawerOpen(false);
      setReloadNonce((n) => n + 1);
    } catch (err: unknown) {
      setFormError(
        err instanceof ApiClientError ? err.message : 'Không thể lưu thay đổi danh mục.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    setDeleteError(null);
    try {
      if (deleteTarget.tab === 'branches') {
        await hqApi.deleteBranch(deleteTarget.id);
      } else if (deleteTarget.tab === 'packages') {
        await hqApi.deletePackage(deleteTarget.id);
      } else {
        await hqApi.deleteProduct(deleteTarget.id);
      }
      setDeleteTarget(null);
      setReloadNonce((n) => n + 1);
    } catch (err: unknown) {
      setDeleteError(err instanceof ApiClientError ? err.message : 'Không thể xóa bản ghi.');
    } finally {
      setSubmitting(false);
    }
  };

  const branchColumns: readonly TableColumn<HqBranchCatalogItem>[] = useMemo(
    () => [
      {
        key: 'code',
        header: 'Mã chi nhánh',
        render: (r) => <span className="font-mono text-xs font-semibold">{r.branchId}</span>,
      },
      {
        key: 'name',
        header: 'Tên chi nhánh',
        render: (r) => (
          <div>
            <div className="font-medium">{r.branchName}</div>
            <Badge
              tone={
                r.status === 'Đang hoạt động'
                  ? 'success'
                  : r.status === 'Tạm dừng'
                    ? 'warning'
                    : 'danger'
              }
            >
              {r.status}
            </Badge>
          </div>
        ),
      },
      { key: 'address', header: 'Địa chỉ', render: (r) => r.address },
      {
        key: 'phone',
        header: 'Số điện thoại',
        render: (r) => <span className="tabular-nums">{r.phone}</span>,
      },
      {
        key: 'hours',
        header: 'Giờ hoạt động',
        render: (r) => (
          <span className="tabular-nums">
            {r.openTime} – {r.closeTime}
          </span>
        ),
      },
      {
        key: 'capacity',
        header: 'Sức chứa tối đa',
        align: 'right',
        render: (r) => <span className="font-semibold tabular-nums">{r.capacity}</span>,
      },
      {
        key: 'actions',
        header: 'Thao tác',
        align: 'right',
        render: (r) => (
          <div className="inline-flex items-center gap-1.5">
            <Button variant="outline" size="sm" onClick={() => openEditBranch(r)}>
              <Edit3 size={13} />
              Sửa
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setDeleteError(null);
                setDeleteTarget({
                  tab: 'branches',
                  id: r.branchId,
                  name: r.branchName,
                  referenced: r.referenced,
                });
              }}
            >
              <Trash2 size={13} />
              Xóa
            </Button>
          </div>
        ),
      },
    ],
    [openEditBranch],
  );

  const packageColumns: readonly TableColumn<HqPackageCatalogItem>[] = useMemo(
    () => [
      {
        key: 'code',
        header: 'Mã gói',
        render: (r) => <span className="font-mono text-xs font-semibold">{r.packageId}</span>,
      },
      {
        key: 'name',
        header: 'Tên gói dịch vụ',
        render: (r) => <span className="font-medium">{r.packageName}</span>,
      },
      {
        key: 'cat',
        header: 'Loại dịch vụ',
        render: (r) => <Badge tone="info">{r.categoryLabel}</Badge>,
      },
      { key: 'dur', header: 'Thời hạn sử dụng', render: (r) => r.durationLabel },
      {
        key: 'price',
        header: 'Đơn giá',
        align: 'right',
        render: (r) => <span className="font-semibold tabular-nums">{formatVnd(r.unitPrice)}</span>,
      },
      {
        key: 'actions',
        header: 'Thao tác',
        align: 'right',
        render: (r) => (
          <div className="inline-flex items-center gap-1.5">
            <Button variant="outline" size="sm" onClick={() => openEditPackage(r)}>
              <Edit3 size={13} />
              Sửa
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setDeleteError(null);
                setDeleteTarget({
                  tab: 'packages',
                  id: r.packageId,
                  name: r.packageName,
                  referenced: r.referenced,
                });
              }}
            >
              <Trash2 size={13} />
              Xóa
            </Button>
          </div>
        ),
      },
    ],
    [openEditPackage],
  );

  const productColumns: readonly TableColumn<HqProductCatalogItem>[] = useMemo(
    () => [
      {
        key: 'code',
        header: 'Mã sản phẩm',
        render: (r) => <span className="font-mono text-xs font-semibold">{r.productId}</span>,
      },
      {
        key: 'name',
        header: 'Tên sản phẩm',
        render: (r) => (
          <div>
            <div className="font-medium">{r.productName}</div>
            <div className="text-xs text-zinc-500">{r.productType}</div>
          </div>
        ),
      },
      {
        key: 'stock',
        header: 'Tổng tồn toàn chuỗi',
        align: 'right',
        render: (r) => (
          <span className="tabular-nums">
            {r.totalStockAcrossBranches.toLocaleString('vi-VN')}
          </span>
        ),
      },
      {
        key: 'price',
        header: 'Đơn giá',
        align: 'right',
        render: (r) => <span className="font-semibold tabular-nums">{formatVnd(r.unitPrice)}</span>,
      },
      {
        key: 'actions',
        header: 'Thao tác',
        align: 'right',
        render: (r) => (
          <div className="inline-flex items-center gap-1.5">
            <Button variant="outline" size="sm" onClick={() => openEditProduct(r)}>
              <Edit3 size={13} />
              Sửa
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setDeleteError(null);
                setDeleteTarget({
                  tab: 'products',
                  id: r.productId,
                  name: r.productName,
                  referenced: r.referenced,
                });
              }}
            >
              <Trash2 size={13} />
              Xóa
            </Button>
          </div>
        ),
      },
    ],
    [openEditProduct],
  );

  const tierColumns: readonly TableColumn<HqMembershipTierItem>[] = useMemo(
    () => [
      {
        key: 'code',
        header: 'Mã hạng',
        render: (r) => <span className="font-mono text-xs font-semibold">{r.tierId}</span>,
      },
      {
        key: 'name',
        header: 'Tên hạng',
        render: (r) => (
          <div className="flex items-center gap-2 font-semibold">
            <Award size={15} className="text-amber-500" />
            {r.tierName}
          </div>
        ),
      },
      {
        key: 'threshold',
        header: 'Ngưỡng chi tiêu',
        align: 'right',
        render: (r) => <span className="tabular-nums">{formatVnd(r.spendThreshold)}</span>,
      },
      {
        key: 'discount',
        header: 'Tỷ lệ giảm giá',
        align: 'right',
        render: (r) => <Badge tone="success">{r.discountPercent}%</Badge>,
      },
      {
        key: 'points',
        header: 'Chính sách tích điểm',
        render: (r) => (
          <span className="inline-flex items-center gap-1.5 text-xs text-zinc-600">
            <Lock size={12} />
            {r.pointsPolicy}
          </span>
        ),
      },
      {
        key: 'actions',
        header: 'Thao tác',
        align: 'right',
        render: (r) => (
          <Button variant="outline" size="sm" onClick={() => openEditTier(r)}>
            <Edit3 size={13} />
            Chỉnh sửa
          </Button>
        ),
      },
    ],
    [openEditTier],
  );

  const ctaLabel =
    tab === 'branches'
      ? '+ Thêm chi nhánh'
      : tab === 'packages'
        ? '+ Thêm gói dịch vụ'
        : tab === 'products'
          ? '+ Thêm sản phẩm'
          : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">Quản lý danh mục</h1>
          <p className="mt-1 text-sm text-zinc-600">
            Quản trị danh mục chuẩn toàn chuỗi: chi nhánh, gói dịch vụ, sản phẩm bán lẻ và chính sách hạng hội viên.
          </p>
        </div>
        {ctaLabel && (
          <Button variant="primary" onClick={openCreateDrawer}>
            <Plus size={16} />
            {ctaLabel}
          </Button>
        )}
      </div>

      {/* 4 Summary Cards / Tab Switchers */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => setTab('branches')}
          className={`rounded-xl border p-4 text-left transition ${
            tab === 'branches'
              ? 'border-zinc-950 bg-zinc-950 text-white'
              : 'border-zinc-200 bg-white text-zinc-900 hover:border-zinc-400'
          }`}
        >
          <div className="flex items-center justify-between text-xs opacity-80">
            <span>Chi nhánh</span>
            <Building2 size={16} />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums">
            {summary?.branchesCount ?? '—'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setTab('packages')}
          className={`rounded-xl border p-4 text-left transition ${
            tab === 'packages'
              ? 'border-zinc-950 bg-zinc-950 text-white'
              : 'border-zinc-200 bg-white text-zinc-900 hover:border-zinc-400'
          }`}
        >
          <div className="flex items-center justify-between text-xs opacity-80">
            <span>Gói dịch vụ</span>
            <Package size={16} />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums">
            {summary?.packagesCount ?? '—'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setTab('products')}
          className={`rounded-xl border p-4 text-left transition ${
            tab === 'products'
              ? 'border-zinc-950 bg-zinc-950 text-white'
              : 'border-zinc-200 bg-white text-zinc-900 hover:border-zinc-400'
          }`}
        >
          <div className="flex items-center justify-between text-xs opacity-80">
            <span>Sản phẩm</span>
            <ShoppingBag size={16} />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums">
            {summary?.productsCount ?? '—'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setTab('tiers')}
          className={`rounded-xl border p-4 text-left transition ${
            tab === 'tiers'
              ? 'border-zinc-950 bg-zinc-950 text-white'
              : 'border-zinc-200 bg-white text-zinc-900 hover:border-zinc-400'
          }`}
        >
          <div className="flex items-center justify-between text-xs opacity-80">
            <span>Hạng hội viên</span>
            <Award size={16} />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums">{summary?.tiersCount ?? 3}</div>
        </button>
      </div>

      {error && (
        <ErrorState
          message={error}
          retryLabel="Thử lại"
          onRetry={() => setReloadNonce((n) => n + 1)}
        />
      )}

      {/* Tab 1: Branches */}
      {tab === 'branches' && (
        <Card title="Danh sách chi nhánh">
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end">
            <FormField label="Tìm kiếm chi nhánh" htmlFor="cat-br-search">
              <TextInput
                id="cat-br-search"
                placeholder="Nhập mã hoặc tên chi nhánh..."
                value={branchSearch}
                onChange={(e) => {
                  setBranchSearch(e.target.value);
                  setBranchPage(0);
                }}
              />
            </FormField>
            <FormField label="Trạng thái" htmlFor="cat-br-status">
              <Select
                id="cat-br-status"
                value={branchStatus}
                onChange={(e) => {
                  setBranchStatus(e.target.value);
                  setBranchPage(0);
                }}
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="Đang hoạt động">Đang hoạt động</option>
                <option value="Tạm dừng">Tạm dừng</option>
                <option value="Đóng cửa">Đóng cửa</option>
              </Select>
            </FormField>
            <FormField label="Sắp xếp" htmlFor="cat-br-sort">
              <Select
                id="cat-br-sort"
                value={branchSort}
                onChange={(e) =>
                  setBranchSort(e.target.value as 'code' | 'name' | 'capacity_desc')
                }
              >
                <option value="code">Sắp xếp: Mã chi nhánh</option>
                <option value="name">Sắp xếp: Tên chi nhánh</option>
                <option value="capacity_desc">Sắp xếp: Sức chứa giảm dần</option>
              </Select>
            </FormField>
            <div>
              <Button
                variant="outline"
                onClick={() => {
                  setBranchSearch('');
                  setBranchStatus('all');
                  setBranchSort('code');
                  setBranchPage(0);
                }}
              >
                Xóa bộ lọc
              </Button>
            </div>
          </div>

          {loading ? (
            <LoadingState message="Đang tải danh sách chi nhánh..." />
          ) : (
            <>
              <DataTable columns={branchColumns} rows={branches} rowKey={(r) => r.branchId} />
              <Pagination
                page={branchPage}
                pageCount={branchTotalPages}
                onPageChange={setBranchPage}
                labels={PAGINATION_LABELS}
              />
            </>
          )}
        </Card>
      )}

      {/* Tab 2: Service Packages */}
      {tab === 'packages' && (
        <Card title="Danh mục gói dịch vụ">
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end">
            <FormField label="Tìm kiếm gói dịch vụ" htmlFor="cat-pkg-search">
              <TextInput
                id="cat-pkg-search"
                placeholder="Nhập mã gói hoặc tên gói dịch vụ..."
                value={pkgSearch}
                onChange={(e) => {
                  setPkgSearch(e.target.value);
                  setPkgPage(0);
                }}
              />
            </FormField>
            <FormField label="Loại dịch vụ" htmlFor="cat-pkg-category">
              <Select
                id="cat-pkg-category"
                value={pkgCategory}
                onChange={(e) => {
                  setPkgCategory(e.target.value);
                  setPkgPage(0);
                }}
              >
                <option value="all">Tất cả loại dịch vụ</option>
                <option value="Gym">Gym</option>
                <option value="Yoga">Yoga</option>
                <option value="PT 1-1">PT (1-1)</option>
                <option value="Spa">Spa</option>
              </Select>
            </FormField>
            <FormField label="Sắp xếp" htmlFor="cat-pkg-sort">
              <Select
                id="cat-pkg-sort"
                value={pkgSort}
                onChange={(e) => setPkgSort(e.target.value as 'code' | 'price_asc' | 'price_desc')}
              >
                <option value="code">Mã gói</option>
                <option value="price_asc">Giá tăng dần</option>
                <option value="price_desc">Giá giảm dần</option>
              </Select>
            </FormField>
            <div>
              <Button
                variant="outline"
                onClick={() => {
                  setPkgSearch('');
                  setPkgCategory('all');
                  setPkgSort('code');
                  setPkgPage(0);
                }}
              >
                Xóa bộ lọc
              </Button>
            </div>
          </div>

          {loading ? (
            <LoadingState message="Đang tải danh mục gói dịch vụ..." />
          ) : (
            <>
              <DataTable columns={packageColumns} rows={packages} rowKey={(r) => r.packageId} />
              <Pagination
                page={pkgPage}
                pageCount={pkgTotalPages}
                onPageChange={setPkgPage}
                labels={PAGINATION_LABELS}
              />
            </>
          )}
        </Card>
      )}

      {/* Tab 3: Products */}
      {tab === 'products' && (
        <Card title="Danh mục sản phẩm bán lẻ">
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end">
            <FormField label="Tìm kiếm sản phẩm" htmlFor="cat-prod-search">
              <TextInput
                id="cat-prod-search"
                placeholder="Nhập mã sản phẩm hoặc tên sản phẩm..."
                value={prodSearch}
                onChange={(e) => {
                  setProdSearch(e.target.value);
                  setProdPage(0);
                }}
              />
            </FormField>
            <FormField label="Nhóm sản phẩm" htmlFor="cat-prod-type">
              <Select
                id="cat-prod-type"
                value={prodType}
                onChange={(e) => {
                  setProdType(e.target.value);
                  setProdPage(0);
                }}
              >
                <option value="all">Tất cả nhóm</option>
                <option value="Thực phẩm bổ sung">Thực phẩm bổ sung</option>
                <option value="Phụ kiện">Phụ kiện</option>
                <option value="Đồ tập">Đồ tập</option>
                <option value="Nước uống">Nước uống</option>
              </Select>
            </FormField>
            <FormField label="Sắp xếp" htmlFor="cat-prod-sort">
              <Select
                id="cat-prod-sort"
                value={prodSort}
                onChange={(e) =>
                  setProdSort(e.target.value as 'code' | 'price_asc' | 'price_desc')
                }
              >
                <option value="code">Mã sản phẩm</option>
                <option value="price_asc">Giá tăng dần</option>
                <option value="price_desc">Giá giảm dần</option>
              </Select>
            </FormField>
            <div>
              <Button
                variant="outline"
                onClick={() => {
                  setProdSearch('');
                  setProdType('all');
                  setProdSort('code');
                  setProdPage(0);
                }}
              >
                Xóa bộ lọc
              </Button>
            </div>
          </div>

          {loading ? (
            <LoadingState message="Đang tải danh mục sản phẩm..." />
          ) : (
            <>
              <DataTable columns={productColumns} rows={products} rowKey={(r) => r.productId} />
              <Pagination
                page={prodPage}
                pageCount={prodTotalPages}
                onPageChange={setProdPage}
                labels={PAGINATION_LABELS}
              />
            </>
          )}
        </Card>
      )}

      {/* Tab 4: Membership Tiers (UIDEC-04) */}
      {tab === 'tiers' && (
        <Card
          title="Chính sách hạng hội viên"
          subtitle="Ngưỡng chi tiêu và tỷ lệ chiết khấu phải tăng dần theo thứ tự Silver → Gold → Platinum. Chính sách tích điểm được cố định toàn hệ thống."
        >
          {loading ? (
            <LoadingState message="Đang tải chính sách hạng hội viên..." />
          ) : (
            <DataTable columns={tierColumns} rows={tiers} rowKey={(r) => r.tierId} />
          )}
        </Card>
      )}

      {/* Master Create/Edit Drawer */}
      <Drawer
        open={drawerOpen}
        title={editingId ? `Chi tiết danh mục (${editingId})` : 'Thêm mới danh mục'}
        onClose={() => setDrawerOpen(false)}
      >
        <form onSubmit={(e) => void handleSubmitForm(e)} className="space-y-4">
          {formError && <ErrorState message={formError} />}

          {tab === 'branches' && (
            <>
              {!editingId && (
                <FormField
                  label="Mã chi nhánh (tùy chọn, để trống tự sinh)"
                  htmlFor="br-id"
                >
                  <TextInput
                    id="br-id"
                    placeholder="VD: CN13"
                    value={brForm.branchId}
                    onChange={(e) => setBrForm((p) => ({ ...p, branchId: e.target.value }))}
                  />
                </FormField>
              )}
              <FormField label="Tên chi nhánh *" htmlFor="br-name">
                <TextInput
                  id="br-name"
                  required
                  value={brForm.branchName}
                  onChange={(e) => setBrForm((p) => ({ ...p, branchName: e.target.value }))}
                />
              </FormField>
              <FormField label="Trạng thái *" htmlFor="br-status">
                <Select
                  id="br-status"
                  value={brForm.status}
                  onChange={(e) => setBrForm((p) => ({ ...p, status: e.target.value }))}
                >
                  <option value="Đang hoạt động">Đang hoạt động</option>
                  <option value="Tạm dừng">Tạm dừng</option>
                  <option value="Đóng cửa">Đóng cửa</option>
                </Select>
              </FormField>
              <FormField label="Địa chỉ *" htmlFor="br-address">
                <TextInput
                  id="br-address"
                  required
                  value={brForm.address}
                  onChange={(e) => setBrForm((p) => ({ ...p, address: e.target.value }))}
                />
              </FormField>
              <FormField label="Số điện thoại *" htmlFor="br-phone">
                <TextInput
                  id="br-phone"
                  required
                  placeholder="0901234567"
                  value={brForm.phone}
                  onChange={(e) => setBrForm((p) => ({ ...p, phone: e.target.value }))}
                />
              </FormField>
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Giờ mở cửa *" htmlFor="br-open">
                  <TextInput
                    id="br-open"
                    type="time"
                    required
                    value={brForm.openTime}
                    onChange={(e) => setBrForm((p) => ({ ...p, openTime: e.target.value }))}
                  />
                </FormField>
                <FormField label="Giờ đóng cửa *" htmlFor="br-close">
                  <TextInput
                    id="br-close"
                    type="time"
                    required
                    value={brForm.closeTime}
                    onChange={(e) => setBrForm((p) => ({ ...p, closeTime: e.target.value }))}
                  />
                </FormField>
              </div>
              <FormField label="Sức chứa tối đa *" htmlFor="br-cap">
                <TextInput
                  id="br-cap"
                  type="number"
                  min={1}
                  required
                  value={brForm.capacity}
                  onChange={(e) => setBrForm((p) => ({ ...p, capacity: e.target.value }))}
                />
              </FormField>
            </>
          )}

          {tab === 'packages' && (
            <>
              {!editingId && (
                <FormField label="Mã gói (tùy chọn, để trống tự sinh)" htmlFor="pkg-id">
                  <TextInput
                    id="pkg-id"
                    placeholder="VD: GDV17"
                    value={pkgForm.packageId}
                    onChange={(e) => setPkgForm((p) => ({ ...p, packageId: e.target.value }))}
                  />
                </FormField>
              )}
              <FormField label="Tên gói dịch vụ *" htmlFor="pkg-name">
                <TextInput
                  id="pkg-name"
                  required
                  value={pkgForm.packageName}
                  onChange={(e) => setPkgForm((p) => ({ ...p, packageName: e.target.value }))}
                />
              </FormField>
              <FormField
                label="Loại dịch vụ *"
                htmlFor="pkg-cat"
                hint={editingId ? 'Phân loại dịch vụ cố định sau khi tạo gói.' : undefined}
              >
                <Select
                  id="pkg-cat"
                  disabled={Boolean(editingId)}
                  value={pkgForm.category}
                  onChange={(e) =>
                    setPkgForm((p) => ({
                      ...p,
                      category: e.target.value as 'Gym' | 'Yoga' | 'PT 1-1' | 'Spa',
                    }))
                  }
                >
                  <option value="Gym">Gym</option>
                  <option value="Yoga">Yoga</option>
                  <option value="PT 1-1">PT 1-1</option>
                  <option value="Spa">Spa</option>
                </Select>
              </FormField>
              <FormField label="Thời hạn sử dụng (ngày)" htmlFor="pkg-dur">
                <TextInput
                  id="pkg-dur"
                  type="number"
                  min={1}
                  placeholder="Để trống nếu theo lượt"
                  value={pkgForm.durationDays}
                  onChange={(e) => setPkgForm((p) => ({ ...p, durationDays: e.target.value }))}
                />
              </FormField>
              {pkgForm.category === 'PT 1-1' && (
                <FormField label="Số buổi PT *" htmlFor="pkg-pt">
                  <TextInput
                    id="pkg-pt"
                    type="number"
                    min={1}
                    required
                    value={pkgForm.ptSessions}
                    onChange={(e) => setPkgForm((p) => ({ ...p, ptSessions: e.target.value }))}
                  />
                </FormField>
              )}
              <FormField label="Đơn giá niêm yết (VNĐ) *" htmlFor="pkg-price">
                <TextInput
                  id="pkg-price"
                  type="number"
                  min={1000}
                  required
                  value={pkgForm.unitPrice}
                  onChange={(e) => setPkgForm((p) => ({ ...p, unitPrice: e.target.value }))}
                />
              </FormField>
            </>
          )}

          {tab === 'products' && (
            <>
              {!editingId && (
                <FormField label="Mã sản phẩm (tùy chọn, để trống tự sinh)" htmlFor="prod-id">
                  <TextInput
                    id="prod-id"
                    placeholder="VD: SP25"
                    value={prodForm.productId}
                    onChange={(e) => setProdForm((p) => ({ ...p, productId: e.target.value }))}
                  />
                </FormField>
              )}
              <FormField label="Tên sản phẩm *" htmlFor="prod-name">
                <TextInput
                  id="prod-name"
                  required
                  value={prodForm.productName}
                  onChange={(e) => setProdForm((p) => ({ ...p, productName: e.target.value }))}
                />
              </FormField>
              <FormField label="Nhóm sản phẩm *" htmlFor="prod-type">
                <Select
                  id="prod-type"
                  value={prodForm.productType}
                  onChange={(e) => setProdForm((p) => ({ ...p, productType: e.target.value }))}
                >
                  <option value="Thực phẩm bổ sung">Thực phẩm bổ sung</option>
                  <option value="Phụ kiện">Phụ kiện</option>
                  <option value="Đồ tập">Đồ tập</option>
                  <option value="Nước uống">Nước uống</option>
                </Select>
              </FormField>
              <FormField label="Đơn giá niêm yết (VNĐ) *" htmlFor="prod-price">
                <TextInput
                  id="prod-price"
                  type="number"
                  min={1000}
                  required
                  value={prodForm.unitPrice}
                  onChange={(e) => setProdForm((p) => ({ ...p, unitPrice: e.target.value }))}
                />
              </FormField>
            </>
          )}

          {tab === 'tiers' && (
            <>
              <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-sm">
                Đang cấu hình hạng: <strong>{tierForm.tierName}</strong> ({editingId})
              </div>
              <FormField label="Ngưỡng chi tiêu năm (VNĐ) *" htmlFor="tier-threshold">
                <TextInput
                  id="tier-threshold"
                  type="number"
                  min={0}
                  required
                  value={tierForm.spendThreshold}
                  onChange={(e) =>
                    setTierForm((p) => ({ ...p, spendThreshold: e.target.value }))
                  }
                />
              </FormField>
              <FormField label="Tỷ lệ giảm giá (%) *" htmlFor="tier-discount">
                <TextInput
                  id="tier-discount"
                  type="number"
                  min={0}
                  max={100}
                  step="0.1"
                  required
                  value={tierForm.discountPercent}
                  onChange={(e) =>
                    setTierForm((p) => ({ ...p, discountPercent: e.target.value }))
                  }
                />
              </FormField>
              {/* UIDEC-04: Points policy is strictly read-only label, NO editable input */}
              <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-700">
                  <Lock size={13} />
                  Chính sách tích điểm (Cố định — chỉ đọc)
                </div>
                <p className="mt-1 text-sm text-zinc-800" data-testid="readonly-points-policy">
                  {tierForm.pointsPolicy}
                </p>
              </div>
            </>
          )}

          <div className="flex items-center justify-end gap-2 pt-3">
            <Button variant="outline" type="button" onClick={() => setDrawerOpen(false)}>
              Hủy
            </Button>
            <Button variant="primary" type="submit" loading={submitting}>
              Lưu thay đổi
            </Button>
          </div>
        </form>
      </Drawer>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        title="Xác nhận xóa bản ghi"
        onClose={() => setDeleteTarget(null)}
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-sm text-zinc-700">
              Bạn có chắc chắn muốn xóa <strong>{deleteTarget.name}</strong> ({deleteTarget.id}) khỏi danh mục?
            </p>
            {deleteTarget.referenced && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                Bản ghi này đã phát sinh dữ liệu tham chiếu (hóa đơn, nhân sự, hội viên hoặc tồn kho). Hệ thống bảo toàn lịch sử và không cho phép xóa cứng.
              </div>
            )}
            {deleteError && <ErrorState message={deleteError} />}
            <div className="flex items-center justify-end gap-2">
              <Button variant="outline" onClick={() => setDeleteTarget(null)}>
                Hủy
              </Button>
              <Button
                variant="danger"
                disabled={deleteTarget.referenced}
                loading={submitting}
                onClick={() => void handleConfirmDelete()}
              >
                Xác nhận xóa
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
