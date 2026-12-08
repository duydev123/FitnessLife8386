import crypto from 'node:crypto';
import type { AuthUser } from '../../types/auth.types.js';
import { ROLES } from '../../types/roles.js';
import { AppError } from '../../utils/appError.js';
import { inventoryRepository } from './inventory.repository.js';
import type {
  CancelTransferBody,
  CreateTransferBody,
  InventorySummaryQuery,
  ListStockQuery,
  ListTransfersQuery,
  UpdateThresholdBody,
} from './inventory.schema.js';
import type {
  BranchStockListResponseDto,
  InventorySummaryDto,
  TransferListResponseDto,
} from './inventory.types.js';

function resolveBranchId(user: AuthUser, requestedBranchId?: string): string {
  if (user.role === ROLES.HEADQUARTERS) {
    if (!requestedBranchId) {
      throw new AppError(400, 'BRANCH_ID_REQUIRED', 'branchId is required for headquarters');
    }
    return requestedBranchId;
  }
  if (!user.branchId) {
    throw new AppError(403, 'BRANCH_CONTEXT_MISSING', 'Branch assignment is required');
  }
  return user.branchId;
}

export const inventoryService = {
  async getSummary(user: AuthUser, query: InventorySummaryQuery): Promise<InventorySummaryDto> {
    const branchId = resolveBranchId(user, query.branchId);
    const summary = await inventoryRepository.getSummary(branchId);
    if (!summary) {
      throw new AppError(404, 'BRANCH_NOT_FOUND', `Branch ${branchId} not found`);
    }
    return summary;
  },

  async listStock(
    user: AuthUser,
    query: ListStockQuery,
    paramBranchId?: string,
  ): Promise<BranchStockListResponseDto> {
    const branchId = resolveBranchId(user, paramBranchId ?? query.branchId);
    const { items, total } = await inventoryRepository.listStock({
      branchId,
      search: query.search,
      status: query.status,
      sort: query.sort,
      page: query.page,
      pageSize: query.pageSize,
    });

    return {
      items,
      total,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    };
  },

  async updateWarningThreshold(
    user: AuthUser,
    productId: string,
    body: UpdateThresholdBody,
  ): Promise<{ branchId: string; productId: string; warningThreshold: number }> {
    const branchId = resolveBranchId(user, body.branchId);
    await inventoryRepository.updateWarningThreshold(branchId, productId, body.warningThreshold);
    return { branchId, productId, warningThreshold: body.warningThreshold };
  },

  async listTransfers(
    user: AuthUser,
    query: ListTransfersQuery,
  ): Promise<TransferListResponseDto> {
    const branchId = resolveBranchId(user, query.branchId);
    const { items, total } = await inventoryRepository.listTransfers({
      branchId,
      status: query.status,
      page: query.page,
      pageSize: query.pageSize,
    });

    return {
      items,
      total,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    };
  },

  async createTransfer(
    user: AuthUser,
    body: CreateTransferBody,
  ): Promise<{ transferId: string }> {
    const fromBranchId = resolveBranchId(user, body.fromBranchId);
    if (fromBranchId === body.toBranchId) {
      throw new AppError(400, 'SAME_BRANCH_TRANSFER', 'Chi nhánh nhận phải khác chi nhánh xuất');
    }

    const suffix = `${Date.now().toString(36).toUpperCase()}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const transferId = `PCK_${suffix}`.slice(0, 20);

    const items = body.items.map((item, idx) => ({
      detailId: `CT_${suffix}_${idx + 1}`.slice(0, 20),
      productId: item.productId,
      quantity: item.quantity,
    }));

    await inventoryRepository.createTransfer({
      transferId,
      fromBranchId,
      toBranchId: body.toBranchId,
      staffId: user.userId,
      items,
    });

    return { transferId };
  },

  async dispatchTransfer(user: AuthUser, transferId: string): Promise<{ transferId: string }> {
    const transfer = await inventoryRepository.findTransferById(transferId);
    if (!transfer) {
      throw new AppError(404, 'TRANSFER_NOT_FOUND', `Không tìm thấy phiếu chuyển kho ${transferId}`);
    }
    if (user.role !== ROLES.HEADQUARTERS && transfer.fromBranchId !== user.branchId) {
      throw new AppError(403, 'BRANCH_ACCESS_DENIED', 'Chỉ chi nhánh xuất mới được xuất kho phiếu này');
    }
    await inventoryRepository.dispatchTransfer(transferId);
    return { transferId };
  },

  async receiveTransfer(user: AuthUser, transferId: string): Promise<{ transferId: string }> {
    const transfer = await inventoryRepository.findTransferById(transferId);
    if (!transfer) {
      throw new AppError(404, 'TRANSFER_NOT_FOUND', `Không tìm thấy phiếu chuyển kho ${transferId}`);
    }
    if (user.role !== ROLES.HEADQUARTERS && transfer.toBranchId !== user.branchId) {
      throw new AppError(403, 'BRANCH_ACCESS_DENIED', 'Chỉ chi nhánh nhận mới được xác nhận nhập kho');
    }
    await inventoryRepository.receiveTransfer(transferId);
    return { transferId };
  },

  async cancelTransfer(
    user: AuthUser,
    transferId: string,
    body: CancelTransferBody,
  ): Promise<{ transferId: string }> {
    const transfer = await inventoryRepository.findTransferById(transferId);
    if (!transfer) {
      throw new AppError(404, 'TRANSFER_NOT_FOUND', `Không tìm thấy phiếu chuyển kho ${transferId}`);
    }
    if (
      user.role !== ROLES.HEADQUARTERS &&
      transfer.fromBranchId !== user.branchId &&
      transfer.toBranchId !== user.branchId
    ) {
      throw new AppError(403, 'BRANCH_ACCESS_DENIED', 'Bạn không có quyền hủy phiếu chi nhánh khác');
    }
    await inventoryRepository.cancelTransfer(transferId, body.returnedToSource);
    return { transferId };
  },
};
