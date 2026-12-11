import type { AuthUser } from '../../types/auth.types.js';
import { ROLES } from '../../types/roles.js';
import { AppError } from '../../utils/appError.js';
import { generateEntityId, resolveBranchId } from '../../utils/moduleHelpers.js';
import { membershipsRepository } from './memberships.repository.js';
import type { PosCatalogQuery, PosCheckoutBody } from './memberships.schema.js';
import type { PosCatalogResponseDto, PosCheckoutReceiptDto } from './memberships.types.js';

export const membershipsService = {
  async getPosCatalog(user: AuthUser, query: PosCatalogQuery): Promise<PosCatalogResponseDto> {
    const branchId = resolveBranchId(user, query.branchId);
    const catalog = await membershipsRepository.getPosCatalog(branchId);
    if (!catalog) {
      throw new AppError(404, 'BRANCH_NOT_FOUND', `Không tìm thấy chi nhánh ${branchId}`);
    }
    return catalog;
  },

  async posCheckout(user: AuthUser, body: PosCheckoutBody): Promise<PosCheckoutReceiptDto> {
    const branchId = resolveBranchId(user, body.branchId);
    const invoiceId = generateEntityId('HD', 20);

    return membershipsRepository.executePosCheckout({
      invoiceId,
      branchId,
      staffId: user.userId,
      memberId: body.memberId,
      paymentMethod: body.paymentMethod,
      serviceItems: body.serviceItems,
      productItems: body.productItems,
    });
  },

  async listSubscriptions(user: AuthUser, branchIdParam?: string) {
    if (user.role === ROLES.MEMBER) {
      return membershipsRepository.listSubscriptions({
        memberId: user.memberId ?? user.userId,
      });
    }
    if (user.role === ROLES.HEADQUARTERS) {
      return membershipsRepository.listSubscriptions(
        branchIdParam ? { branchId: branchIdParam } : {},
      );
    }
    return membershipsRepository.listSubscriptions({
      branchId: resolveBranchId(user, branchIdParam),
    });
  },
};
