import { AppError } from '../../utils/appError.js';
import { generateEntityId } from '../../utils/moduleHelpers.js';
import { membersRepository } from './members.repository.js';
import type {
  CreateMemberBody,
  ListMembersQuery,
  UpdateMemberBody,
} from './members.schema.js';
import type { MemberDetailDto, MembersListResponseDto } from './members.types.js';

export const membersService = {
  async listMembers(query: ListMembersQuery): Promise<MembersListResponseDto> {
    const [kpis, list] = await Promise.all([
      membersRepository.getKpis(),
      membersRepository.listMembers({
        search: query.search,
        tier: query.tier,
        packageStatus: query.packageStatus,
        registeredRange: query.registeredRange,
        page: query.page,
        pageSize: query.pageSize,
      }),
    ]);

    return {
      kpis,
      items: list.items,
      total: list.total,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: Math.max(1, Math.ceil(list.total / query.pageSize)),
    };
  },

  async getMemberDetail(memberId: string): Promise<MemberDetailDto> {
    const detail = await membersRepository.findMemberDetail(memberId);
    if (!detail) {
      throw new AppError(404, 'MEMBER_NOT_FOUND', `Không tìm thấy hội viên ${memberId}`);
    }
    return detail;
  },

  async createMember(body: CreateMemberBody): Promise<MemberDetailDto> {
    const memberId = generateEntityId('HV', 15);

    await membersRepository.createMember({
      memberId,
      fullName: body.fullName,
      phone: body.phone,
      email: body.email,
      nationalId: body.nationalId,
      gender: body.gender,
      birthDate: body.birthDate,
    });

    return this.getMemberDetail(memberId);
  },

  async updateMember(memberId: string, body: UpdateMemberBody): Promise<MemberDetailDto> {
    const ok = await membersRepository.updateMember(memberId, body);
    if (!ok) {
      throw new AppError(404, 'MEMBER_NOT_FOUND', `Không tìm thấy hội viên ${memberId}`);
    }
    return this.getMemberDetail(memberId);
  },
};
