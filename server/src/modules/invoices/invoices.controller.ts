import type { Request, Response } from 'express';
import { AppError } from '../../utils/appError.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { invoicesService } from './invoices.service.js';

export const invoicesController = {
  index: asyncHandler(async (req: Request, res: Response) => {
    const branchId = (req.query.branchId as string | undefined) ?? req.user?.branchId ?? '';
    const data = await invoicesService.listBranchInvoices(branchId, {
      status: req.query.status as string | undefined,
      search: req.query.search as string | undefined,
      channel: req.query.channel as string | undefined,
      paymentMethod: req.query.paymentMethod as string | undefined,
      dateFrom: req.query.dateFrom as string | undefined,
      dateTo: req.query.dateTo as string | undefined,
    });
    res.status(200).json({ success: true, data });
  }),

  show: asyncHandler(async (req: Request, res: Response) => {
    const invoiceId = req.params.id;
    if (!invoiceId) {
      throw new AppError(400, 'INVALID_INVOICE_ID', 'Mã hóa đơn không hợp lệ');
    }
    const branchId = (req.query.branchId as string | undefined) ?? req.user?.branchId ?? '';
    const data = await invoicesService.getBranchInvoice(invoiceId, branchId);
    res.status(200).json({ success: true, data });
  }),

  cancel: asyncHandler(async (req: Request, res: Response) => {
    const invoiceId = req.params.invoiceId ?? req.params.id;
    if (!invoiceId) {
      throw new AppError(400, 'INVALID_INVOICE_ID', 'Mã hóa đơn không hợp lệ');
    }
    const branchId = (req.body.branchId as string | undefined) ?? req.user?.branchId ?? '';
    const isHeadquarters = req.user?.role === 'headquarters';
    const data = await invoicesService.cancelInvoice(
      invoiceId,
      branchId,
      req.body.reason as string,
      isHeadquarters,
    );
    res.status(200).json({
      success: true,
      message: 'Hủy hóa đơn thành công',
      data,
    });
  }),
};
