import type { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { memberPortalService } from './member-portal.service.js';

export const memberPortalController = {
  getOverview: asyncHandler(async (req: Request, res: Response) => {
    const data = await memberPortalService.getOverview(req.user!);
    res.status(200).json({ success: true, data });
  }),

  getQrPass: asyncHandler(async (req: Request, res: Response) => {
    const data = await memberPortalService.getQrPass(req.user!);
    res.status(200).json({ success: true, data });
  }),

  getMemberships: asyncHandler(async (req: Request, res: Response) => {
    const q = req.query as unknown as {
      search?: string;
      status: 'all' | 'Đang hiệu lực' | 'Sắp hết hạn' | 'Hết hạn' | 'Chờ thanh toán';
      category: 'all' | 'Gym' | 'PT 1-1' | 'Yoga' | 'Spa';
      sort: 'exp_asc' | 'exp_desc' | 'purchase_desc';
      page: number;
      limit: number;
    };
    const result = await memberPortalService.getMemberships(req.user!, q);
    res.status(200).json({
      success: true,
      data: result,
      meta: {
        page: q.page,
        limit: q.limit,
        total: result.total,
      },
    });
  }),

  updateProfile: asyncHandler(async (req: Request, res: Response) => {
    const data = await memberPortalService.updateProfile(req.user!, req.body as never);
    res.status(200).json({ success: true, data });
  }),

  getStoreCatalog: asyncHandler(async (req: Request, res: Response) => {
    const q = req.query as { branchId: string; search?: string; category: 'all' | 'packages' | 'products' };
    const data = await memberPortalService.getStoreCatalog(q.branchId, q.search, q.category);
    res.status(200).json({ success: true, data });
  }),

  checkout: asyncHandler(async (req: Request, res: Response) => {
    const data = await memberPortalService.checkout(req.user!, req.body as never);
    res.status(201).json({ success: true, data });
  }),

  paymentCallback: asyncHandler(async (req: Request, res: Response) => {
    const data = await memberPortalService.handlePaymentCallback(req.user!, req.body as never);
    res.status(200).json({ success: true, data });
  }),

  externalWebhook: asyncHandler(async (req: Request, res: Response) => {
    const data = await memberPortalService.handleExternalWebhook(req.body as never);
    res.status(200).json({ success: true, data });
  }),

  getPaymentSession: asyncHandler(async (req: Request, res: Response) => {
    const { maHoaDon } = req.params as { maHoaDon: string };
    const data = await memberPortalService.getPaymentSession(req.user!, maHoaDon);
    res.status(200).json({ success: true, data });
  }),

  retryPayment: asyncHandler(async (req: Request, res: Response) => {
    const { maHoaDon } = req.params as { maHoaDon: string };
    const { paymentMethod } = req.body as { paymentMethod?: 'VNPay' | 'Thẻ' };
    const data = await memberPortalService.retryPayment(req.user!, maHoaDon, paymentMethod);
    res.status(200).json({ success: true, data });
  }),

  cancelPendingPayment: asyncHandler(async (req: Request, res: Response) => {
    const { maHoaDon } = req.params as { maHoaDon: string };
    const data = await memberPortalService.cancelPendingPayment(req.user!, maHoaDon);
    res.status(200).json({ success: true, data });
  }),

  getInvoiceDetail: asyncHandler(async (req: Request, res: Response) => {
    const { maHoaDon } = req.params as { maHoaDon: string };
    const data = await memberPortalService.getInvoiceDetail(req.user!, maHoaDon);
    res.status(200).json({ success: true, data });
  }),

  getPtOptions: asyncHandler(async (req: Request, res: Response) => {
    const data = await memberPortalService.getPtOptions(req.user!);
    res.status(200).json({ success: true, data });
  }),

  getPtSlots: asyncHandler(async (req: Request, res: Response) => {
    const data = await memberPortalService.getPtSlots(req.query as never);
    res.status(200).json({ success: true, data });
  }),

  bookPt: asyncHandler(async (req: Request, res: Response) => {
    const data = await memberPortalService.bookPt(req.user!, req.body as never);
    res.status(201).json({ success: true, data });
  }),

  reschedulePt: asyncHandler(async (req: Request, res: Response) => {
    const data = await memberPortalService.reschedulePt(
      req.user!,
      req.params['appointmentId'] as string,
      req.body as never,
    );
    res.status(200).json({ success: true, data });
  }),

  cancelPt: asyncHandler(async (req: Request, res: Response) => {
    const data = await memberPortalService.cancelPt(
      req.user!,
      req.params['appointmentId'] as string,
    );
    res.status(200).json({ success: true, data });
  }),

  getCheckinHistory: asyncHandler(async (req: Request, res: Response) => {
    const q = req.query as unknown as {
      branchId?: string;
      from?: string;
      to?: string;
      page: number;
      limit: number;
    };
    const result = await memberPortalService.getCheckinHistory(req.user!, q);
    res.status(200).json({
      success: true,
      data: result.items,
      meta: { page: q.page, limit: q.limit, total: result.total },
    });
  }),

  getPtHistory: asyncHandler(async (req: Request, res: Response) => {
    const q = req.query as unknown as { page: number; limit: number };
    const result = await memberPortalService.getPtHistory(req.user!, q);
    res.status(200).json({
      success: true,
      data: result.items,
      meta: { page: q.page, limit: q.limit, total: result.total },
    });
  }),

  getInvoiceHistory: asyncHandler(async (req: Request, res: Response) => {
    const q = req.query as unknown as { page: number; limit: number };
    const result = await memberPortalService.getInvoiceHistory(req.user!, q);
    res.status(200).json({
      success: true,
      data: result.items,
      meta: { page: q.page, limit: q.limit, total: result.total },
    });
  }),

  submitReview: asyncHandler(async (req: Request, res: Response) => {
    const data = await memberPortalService.submitReview(req.user!, req.body as never);
    res.status(200).json({ success: true, data });
  }),
};
