import { Router } from 'express';
import { dashboardRouter } from '../modules/dashboard/dashboard.routes.js';
import { inventoryRouter } from '../modules/inventory/inventory.routes.js';
import { invoicesRouter } from '../modules/invoices/invoices.routes.js';
import { memberCareRouter } from '../modules/member-care/member-care.routes.js';

export const legacyBranchRouter = Router();

legacyBranchRouter.use('/dashboard', dashboardRouter);
legacyBranchRouter.use('/invoices', invoicesRouter);
legacyBranchRouter.use('/inventory', inventoryRouter);
legacyBranchRouter.use('/member-care', memberCareRouter);
