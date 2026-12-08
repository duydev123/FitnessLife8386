import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button, ErrorState, FormField, Modal } from '../../../components/ui';
import { useBranchInventory } from '../context/branchInventoryContextInstance';
import { branchInventoryApi } from '../services/branchInventoryApi';
import type { BranchStockItem } from '../types';

interface DraftLine {
  productId: string;
  quantity: number;
}

export function CreateTransferModal() {
  const {
    summary,
    createModalOpen,
    setCreateModalOpen,
    actionLoading,
    actionError,
    clearActionError,
    createTransfer,
  } = useBranchInventory();

  const targetBranches = (summary?.branches ?? []).filter(
    (b) => b.branchId !== summary?.branchId,
  );

  const [allInStock, setAllInStock] = useState<BranchStockItem[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [toBranchId, setToBranchId] = useState('');
  const [lines, setLines] = useState<DraftLine[]>([{ productId: '', quantity: 1 }]);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!createModalOpen) return;
    let cancelled = false;
    branchInventoryApi
      .listStock({
        branchId: summary?.branchId,
        status: 'all',
        sort: 'default',
        page: 1,
        pageSize: 100,
      })
      .then((res) => {
        if (!cancelled) {
          const inStock = res.items.filter((i) => i.stockQty > 0);
          setAllInStock(inStock);
          setLoadingCatalog(false);
          if (inStock[0]) {
            setLines((prev) =>
              prev.length === 1 && !prev[0]?.productId
                ? [{ productId: inStock[0].productId, quantity: 1 }]
                : prev,
            );
          }
        }
      })
      .catch(() => {
        if (!cancelled) setLoadingCatalog(false);
      });
    return () => {
      cancelled = true;
    };
  }, [createModalOpen, summary?.branchId]);

  const effectiveToBranch = toBranchId || targetBranches[0]?.branchId || '';

  const handleClose = () => {
    clearActionError();
    setLocalError(null);
    setCreateModalOpen(false);
  };

  const handleAddLine = () => {
    const usedIds = new Set(lines.map((l) => l.productId));
    const nextProd = allInStock.find((p) => !usedIds.has(p.productId)) ?? allInStock[0];
    setLines((prev) => [...prev, { productId: nextProd?.productId ?? '', quantity: 1 }]);
  };

  const handleRemoveLine = (index: number) => {
    setLines((prev) => prev.filter((_, i) => i !== index));
  };

  const handleLineChange = (index: number, patch: Partial<DraftLine>) => {
    setLines((prev) => prev.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (!effectiveToBranch) {
      setLocalError('Vui lòng chọn chi nhánh nhận.');
      return;
    }
    const validLines = lines.filter((l) => l.productId && l.quantity >= 1);
    if (validLines.length === 0) {
      setLocalError('Vui lòng chọn ít nhất 1 sản phẩm với số lượng >= 1.');
      return;
    }
    const seen = new Set<string>();
    for (const line of validLines) {
      if (seen.has(line.productId)) {
        setLocalError('Không được chọn trùng cùng 1 sản phẩm trên nhiều dòng.');
        return;
      }
      seen.add(line.productId);
      const stockItem = allInStock.find((p) => p.productId === line.productId);
      if (stockItem && line.quantity > stockItem.stockQty) {
        setLocalError(`Số lượng chuyển của ${stockItem.productName} vượt quá tồn kho (${stockItem.stockQty}).`);
        return;
      }
    }

    const ok = await createTransfer(effectiveToBranch, validLines);
    if (ok) {
      setLines([{ productId: allInStock[0]?.productId ?? '', quantity: 1 }]);
    }
  };

  const selectStyle = {
    padding: '8px 10px',
    borderRadius: 'var(--fl-radius-md)',
    border: '1px solid var(--fl-border)',
    backgroundColor: 'var(--fl-bg-surface)',
    fontSize: '0.8125rem',
    width: '100%',
  } as const;

  return (
    <Modal open={createModalOpen} title="Lập phiếu chuyển kho mới" onClose={handleClose}>
      <form onSubmit={(e) => void handleSubmit(e)} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {(actionError || localError) && <ErrorState message={localError ?? actionError ?? ''} />}

        <FormField label="Chi nhánh nhận *" htmlFor="transfer-to-branch">
          <select
            id="transfer-to-branch"
            value={effectiveToBranch}
            onChange={(e) => setToBranchId(e.target.value)}
            style={selectStyle}
          >
            {targetBranches.length === 0 ? (
              <option value="">Chưa có chi nhánh đích</option>
            ) : (
              targetBranches.map((b) => (
                <option key={b.branchId} value={b.branchId}>
                  {b.branchId} — {b.branchName}
                </option>
              ))
            )}
          </select>
        </FormField>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--fl-text-primary)' }}>
              Danh sách sản phẩm xuất chuyển *
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddLine}
              disabled={allInStock.length === 0 || lines.length >= allInStock.length}
            >
              <Plus size={13} />
              Thêm dòng
            </Button>
          </div>

          {loadingCatalog ? (
            <div style={{ fontSize: '0.8125rem', color: 'var(--fl-text-muted)' }}>Đang tải danh mục tồn kho...</div>
          ) : allInStock.length === 0 ? (
            <div style={{ fontSize: '0.8125rem', color: 'var(--fl-text-muted)' }}>
              Chi nhánh hiện không có sản phẩm còn tồn.
            </div>
          ) : (
            lines.map((line, idx) => (
              <div
                key={idx}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 90px auto',
                  gap: '8px',
                  alignItems: 'center',
                }}
              >
                <select
                  aria-label={`Sản phẩm dòng ${idx + 1}`}
                  value={line.productId}
                  onChange={(e) => handleLineChange(idx, { productId: e.target.value })}
                  style={selectStyle}
                >
                  <option value="">-- Chọn sản phẩm --</option>
                  {allInStock.map((p) => (
                    <option key={p.productId} value={p.productId}>
                      {p.productId} — {p.productName} (Tồn: {p.stockQty})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  aria-label={`Số lượng dòng ${idx + 1}`}
                  value={line.quantity}
                  onChange={(e) =>
                    handleLineChange(idx, { quantity: Math.max(1, Number(e.target.value) || 1) })
                  }
                  style={selectStyle}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label="Xóa dòng"
                  disabled={lines.length <= 1}
                  onClick={() => handleRemoveLine(idx)}
                  style={{ padding: '6px' }}
                >
                  <Trash2 size={15} />
                </Button>
              </div>
            ))
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
          <Button type="button" variant="outline" onClick={handleClose} disabled={actionLoading}>
            Hủy
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={actionLoading}
            disabled={!effectiveToBranch || allInStock.length === 0}
          >
            Tạo phiếu ({lines.length} mặt hàng)
          </Button>
        </div>
      </form>
    </Modal>
  );
}
