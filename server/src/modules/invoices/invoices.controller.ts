import type { Request, Response } from 'express';
import { AppError } from '../../utils/appError.js';
import type {
  CancelInvoiceBody,
  ListInvoicesQuery,
  PayInvoiceBody,
} from './invoices.schema.js';
import { invoicesService } from './invoices.service.js';

export const invoicesController = {
  async listInvoices(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    }
    const query = req.query as unknown as ListInvoicesQuery;
    const data = await invoicesService.listInvoices(req.user, query);
    res.status(200).json({
      success: true,
      data,
      meta: {
        page: data.page,
        pageSize: data.pageSize,
        total: data.total,
      },
    });
  },

  async getInvoiceDetail(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    }
    const { invoiceId } = req.params as { invoiceId: string };
    const data = await invoicesService.getInvoiceDetail(req.user, invoiceId);
    res.status(200).json({ success: true, data });
  },

  async payInvoice(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    }
    const { invoiceId } = req.params as { invoiceId: string };
    const body = req.body as PayInvoiceBody;
    const data = await invoicesService.payInvoice(req.user, invoiceId, body);
    res.status(200).json({ success: true, data });
  },

  async cancelInvoice(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    }
    const { invoiceId } = req.params as { invoiceId: string };
    const body = req.body as CancelInvoiceBody;
    const data = await invoicesService.cancelInvoice(req.user, invoiceId, body);
    res.status(200).json({ success: true, data });
  },
};
