import type { AuthUser } from '../../types/auth.types.js';
import { ROLES } from '../../types/roles.js';
import { AppError } from '../../utils/appError.js';
import { invoicesRepository } from './invoices.repository.js';
import type {
  CancelInvoiceBody,
  ListInvoicesQuery,
  PayInvoiceBody,
} from './invoices.schema.js';
import type { InvoiceDetailDto, InvoiceListResponseDto } from './invoices.types.js';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function getDefaultDateRange(): { from: string; to: string } {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = pad2(now.getMonth() + 1);
  const dd = pad2(now.getDate());
  return {
    from: `${yyyy}-${mm}-01`,
    to: `${yyyy}-${mm}-${dd}`,
  };
}

function resolveBranchId(user: AuthUser, queryBranchId?: string): string {
  if (user.role === ROLES.HEADQUARTERS) {
    if (!queryBranchId) {
      throw new AppError(400, 'BRANCH_ID_REQUIRED', 'branchId query parameter is required');
    }
    return queryBranchId;
  }
  if (!user.branchId) {
    throw new AppError(403, 'BRANCH_CONTEXT_MISSING', 'Branch assignment is required');
  }
  return user.branchId;
}

export const invoicesService = {
  async listInvoices(user: AuthUser, query: ListInvoicesQuery): Promise<InvoiceListResponseDto> {
    const branchId = resolveBranchId(user, query.branchId);
    const branchName = await invoicesRepository.getBranchName(branchId);
    if (!branchName) {
      throw new AppError(404, 'BRANCH_NOT_FOUND', `Branch ${branchId} not found`);
    }

    const defaults = getDefaultDateRange();
    const fromDate = query.from ?? defaults.from;
    const toDate = query.to ?? defaults.to;
    if (fromDate > toDate) {
      throw new AppError(400, 'INVALID_DATE_RANGE', 'Ngày bắt đầu không được lớn hơn ngày kết thúc');
    }

    const [kpis, list] = await Promise.all([
      invoicesRepository.getKpis(branchId, fromDate, toDate),
      invoicesRepository.listInvoices({
        branchId,
        fromDate,
        toDate,
        search: query.search,
        status: query.status,
        channel: query.channel,
        paymentMethod: query.paymentMethod,
        page: query.page,
        pageSize: query.pageSize,
      }),
    ]);

    return {
      branchId,
      branchName,
      from: fromDate,
      to: toDate,
      kpis,
      items: list.items,
      total: list.total,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: Math.max(1, Math.ceil(list.total / query.pageSize)),
    };
  },

  async getInvoiceDetail(user: AuthUser, invoiceId: string): Promise<InvoiceDetailDto> {
    const detail = await invoicesRepository.findInvoiceDetail(invoiceId);
    if (!detail) {
      throw new AppError(404, 'INVOICE_NOT_FOUND', `Không tìm thấy hóa đơn ${invoiceId}`);
    }
    if (user.role !== ROLES.HEADQUARTERS && user.branchId && detail.branchId !== user.branchId) {
      throw new AppError(403, 'BRANCH_ACCESS_DENIED', 'Bạn không có quyền xem hóa đơn chi nhánh khác');
    }
    return detail;
  },

  async payInvoice(
    user: AuthUser,
    invoiceId: string,
    body: PayInvoiceBody,
  ): Promise<InvoiceDetailDto> {
    await this.getInvoiceDetail(user, invoiceId);
    await invoicesRepository.payInvoice(invoiceId, body.paymentMethod);
    const updated = await invoicesRepository.findInvoiceDetail(invoiceId);
    if (!updated) {
      throw new AppError(404, 'INVOICE_NOT_FOUND', `Không tìm thấy hóa đơn ${invoiceId}`);
    }
    return updated;
  },

  async cancelInvoice(
    user: AuthUser,
    invoiceId: string,
    body: CancelInvoiceBody,
  ): Promise<InvoiceDetailDto> {
    await this.getInvoiceDetail(user, invoiceId);
    await invoicesRepository.cancelInvoice(invoiceId, body.reason, body.restockProducts);
    const updated = await invoicesRepository.findInvoiceDetail(invoiceId);
    if (!updated) {
      throw new AppError(404, 'INVOICE_NOT_FOUND', `Không tìm thấy hóa đơn ${invoiceId}`);
    }
    return updated;
  },
};
