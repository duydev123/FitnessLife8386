import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import type { AuthUser } from '../../types/auth.types.js';
import { ROLES } from '../../types/roles.js';
import { AppError } from '../../utils/appError.js';
import { isEmailConfigured, sendMail } from '../../utils/mailer.js';
import { generateEntityId } from '../../utils/moduleHelpers.js';
import {
  generateOpaqueToken,
  hashPassword,
  sha256Hex,
  verifyPassword,
} from '../../utils/password.js';
import { authRepository, type AccountRow } from './auth.repository.js';
import type {
  AuthSessionDto,
  CompleteProfileInput,
  ForgotPasswordInput,
  KioskAuthInput,
  LoginInput,
  LogoutInput,
  RefreshTokenInput,
  RegisterInput,
  RegisterResultDto,
  ResetPasswordInput,
  VerifyEmailInput,
} from './auth.types.js';

function buildAuthUserFromAccount(acc: AccountRow): AuthUser {
  const userId = acc.mahoivien ?? acc.manhanvien ?? acc.mataikhoan;
  const displayName = acc.hv_hoten ?? acc.nv_hoten ?? acc.email;
  return {
    userId,
    accountId: acc.mataikhoan,
    memberId: acc.mahoivien ?? undefined,
    staffId: acc.manhanvien ?? undefined,
    role: acc.vaitro,
    branchId: acc.nv_machinhanh ?? undefined,
    displayName,
  };
}

async function createSessionForAccount(
  account: AccountRow,
  meta?: { ip?: string | undefined; userAgent?: string | undefined },
): Promise<AuthSessionDto> {
  const user = buildAuthUserFromAccount(account);
  const maPhien = generateEntityId('SES', 36);
  const refreshToken = generateOpaqueToken(32);
  const refreshTokenHash = sha256Hex(refreshToken);
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

  await authRepository.createSession({
    maPhien,
    maTaiKhoan: account.mataikhoan,
    refreshTokenHash,
    ip: meta?.ip,
    userAgent: meta?.userAgent,
    expiresAt,
  });

  return {
    accessToken: authService.issueToken(user),
    refreshToken,
    sessionId: maPhien,
    profileCompleted: account.vaitro !== ROLES.MEMBER || Boolean(account.mahoivien),
    user: {
      userId: user.userId,
      accountId: account.mataikhoan,
      memberId: account.mahoivien ?? undefined,
      staffId: account.manhanvien ?? undefined,
      role: user.role,
      branchId: user.branchId,
      branchName: account.cn_tenchinhanh ?? undefined,
      displayName: user.displayName ?? account.email,
    },
  };
}

export const authService = {
  async registerMember(input: RegisterInput): Promise<RegisterResultDto> {
    const maTaiKhoan = generateEntityId('TK', 25);
    const maToken = generateEntityId('TOK', 36);
    const rawToken = generateOpaqueToken(24);
    const tokenHash = sha256Hex(rawToken);
    const passwordHash = hashPassword(input.password);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    try {
      await authRepository.registerMemberAccount({
        maTaiKhoan,
        email: input.email.trim().toLowerCase(),
        passwordHash,
        maToken,
        tokenHash,
        expiresAt,
      });
    } catch (err) {
      const pgCode = (err as { code?: string })?.code;
      if (pgCode === '23505') {
        throw new AppError(409, 'EMAIL_ALREADY_EXISTS', 'Email này đã được đăng ký tài khoản');
      }
      throw err;
    }

    const emailServiceConfigured = isEmailConfigured();
    if (emailServiceConfigured) {
      await sendMail({
        to: input.email.trim().toLowerCase(),
        subject: '[FitnessLife] Mã xác thực tài khoản hội viên',
        text: `Mã xác thực email của bạn là: ${rawToken} (hiệu lực 24 giờ).`,
        html: `<p>Chào mừng bạn đến với <strong>FitnessLife</strong>.</p><p>Mã xác thực email của bạn là: <code style="font-size:16px;font-weight:bold;">${rawToken}</code></p><p>Mã có hiệu lực trong 24 giờ.</p>`,
      });
    }

    return {
      maTaiKhoan,
      email: input.email.trim().toLowerCase(),
      trangThai: 'Chờ xác thực',
      emailVerificationRequired: true,
      emailServiceConfigured,
      message: emailServiceConfigured
        ? 'Đăng ký thành công. Vui lòng kiểm tra email để xác thực tài khoản.'
        : 'Tài khoản đã được tạo ở trạng thái Chờ xác thực. Dịch vụ gửi email chưa được cấu hình trên máy chủ.',
    };
  },

  async verifyEmail(input: VerifyEmailInput): Promise<{ verified: boolean; accountId: string }> {
    const tokenHash = sha256Hex(input.token);
    const result = await authRepository.consumeVerificationToken({
      tokenHash,
      loaiToken: 'EMAIL_VERIFY',
    });

    if (!result.p_success || !result.p_mataikhoan) {
      const status =
        result.p_code === 'TOKEN_NOT_FOUND'
          ? 404
          : result.p_code === 'TOKEN_ALREADY_USED'
            ? 409
            : result.p_code === 'TOKEN_EXPIRED'
              ? 410
              : 400;
      throw new AppError(status, result.p_code, 'Token xác thực email không hợp lệ hoặc đã hết hạn');
    }

    return { verified: true, accountId: result.p_mataikhoan };
  },

  async resendVerification(emailInput: string): Promise<{
    accepted: boolean;
    emailServiceConfigured: boolean;
    message: string;
  }> {
    const email = emailInput.trim().toLowerCase();
    const account = await authRepository.findAccountByEmail(email);
    const emailServiceConfigured = isEmailConfigured();

    if (
      account &&
      account.trangthai !== 'Tạm khóa' &&
      (!account.emaildaxacthuc || account.trangthai === 'Chờ xác thực')
    ) {
      const maToken = generateEntityId('TOK', 36);
      const rawToken = generateOpaqueToken(24);
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      await authRepository.createEmailVerificationToken({
        maToken,
        maTaiKhoan: account.mataikhoan,
        tokenHash: sha256Hex(rawToken),
        expiresAt,
      });
      if (emailServiceConfigured) {
        await sendMail({
          to: account.email,
          subject: '[FitnessLife] Mã xác thực tài khoản hội viên',
          text: `Mã xác thực email của bạn là: ${rawToken} (hiệu lực 24 giờ).`,
          html: `<p>Bạn đã yêu cầu gửi lại mã xác thực tại <strong>FitnessLife</strong>.</p><p>Mã xác thực email của bạn là: <code style="font-size:16px;font-weight:bold;">${rawToken}</code></p><p>Mã có hiệu lực trong 24 giờ.</p>`,
        });
      }
    }

    return {
      accepted: true,
      emailServiceConfigured,
      message: emailServiceConfigured
        ? 'Nếu tài khoản chưa xác thực tồn tại, mã xác thực mới đã được gửi tới email.'
        : 'Yêu cầu đã được ghi nhận, nhưng dịch vụ gửi email chưa được cấu hình trên máy chủ.',
    };
  },

  async completeMemberProfile(
    user: AuthUser,
    input: CompleteProfileInput,
  ): Promise<{ maHoiVien: string; hoTen: string; accessToken: string }> {
    if (user.role !== ROLES.MEMBER || !user.accountId) {
      throw new AppError(403, 'FORBIDDEN', 'Chỉ tài khoản hội viên mới có thể hoàn tất hồ sơ');
    }

    const account = await authRepository.findAccountById(user.accountId);
    if (!account) {
      throw new AppError(404, 'ACCOUNT_NOT_FOUND', 'Không tìm thấy tài khoản');
    }
    if (!account.emaildaxacthuc || account.trangthai !== 'Hoạt động') {
      throw new AppError(403, 'EMAIL_NOT_VERIFIED', 'Vui lòng xác thực email trước khi liên kết hồ sơ');
    }
    if (account.mahoivien) {
      throw new AppError(409, 'PROFILE_ALREADY_LINKED', 'Tài khoản đã được liên kết hồ sơ hội viên');
    }

    const maHoiVien = generateEntityId('HV', 15);
    await authRepository.createAndLinkMemberProfile({
      maTaiKhoan: account.mataikhoan,
      maHoiVien,
      email: account.email,
      hoTen: input.hoTen,
      sdt: input.sdt,
      cccd: input.cccd,
      gioiTinh: input.gioiTinh,
      ngaySinh: input.ngaySinh,
    });

    const refreshedUser: AuthUser = {
      userId: account.mataikhoan,
      accountId: account.mataikhoan,
      memberId: maHoiVien,
      role: ROLES.MEMBER,
      displayName: input.hoTen,
    };

    return {
      maHoiVien,
      hoTen: input.hoTen,
      accessToken: authService.issueToken(refreshedUser),
    };
  },

  async login(
    input: LoginInput,
    meta?: { ip?: string | undefined; userAgent?: string | undefined },
  ): Promise<AuthSessionDto> {
    if (
      env.NODE_ENV !== 'production' &&
      input.identifier === 'demo' &&
      input.password === 'demo' &&
      input.role
    ) {
      const branchId =
        input.role === ROLES.HEADQUARTERS || input.role === ROLES.MEMBER
          ? undefined
          : (input.branchId ?? 'CN01');

      let branchName: string | undefined;
      if (branchId) {
        try {
          branchName = await authRepository.getBranchName(branchId);
        } catch {
          // Graceful fallback when database is not connected in local preview
        }
      }

      const user: AuthUser = {
        userId: input.role === ROLES.MEMBER ? 'TK_DEMO_MEMBER' : `DEMO_${input.role.toUpperCase()}`,
        accountId: input.role === ROLES.MEMBER ? 'TK_DEMO_MEMBER' : undefined,
        memberId: input.role === ROLES.MEMBER ? 'HV0001' : undefined,
        role: input.role,
        branchId,
        displayName: `Preview (${input.role})`,
      };

      return {
        accessToken: authService.issueToken(user),
        user: {
          userId: user.userId,
          accountId: user.accountId,
          memberId: user.memberId,
          role: user.role,
          branchId: user.branchId,
          branchName,
          displayName: user.displayName ?? `Preview (${input.role})`,
        },
      };
    }

    const account = await authRepository.findAccountByEmail(input.identifier);
    if (!account || !verifyPassword(input.password, account.passwordhash)) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu không chính xác');
    }

    if (account.trangthai === 'Tạm khóa') {
      throw new AppError(403, 'ACCOUNT_DISABLED', 'Tài khoản của bạn đã bị tạm khóa');
    }

    if (!account.emaildaxacthuc || account.trangthai === 'Chờ xác thực') {
      throw new AppError(403, 'EMAIL_NOT_VERIFIED', 'Vui lòng xác thực email trước khi đăng nhập');
    }

    return createSessionForAccount(account, meta);
  },

  async refresh(
    input: RefreshTokenInput,
    meta?: { ip?: string | undefined; userAgent?: string | undefined },
  ): Promise<AuthSessionDto> {
    const oldHash = sha256Hex(input.refreshToken);
    const maPhienMoi = generateEntityId('SES', 36);
    const newRefreshToken = generateOpaqueToken(32);
    const newHash = sha256Hex(newRefreshToken);
    const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

    const rotated = await authRepository.rotateRefreshToken({
      oldRefreshTokenHash: oldHash,
      maPhienMoi,
      newRefreshTokenHash: newHash,
      expiresAt,
      ip: meta?.ip,
      userAgent: meta?.userAgent,
    });

    if (!rotated.p_success || !rotated.p_mataikhoan) {
      const status =
        rotated.p_code === 'ACCOUNT_DISABLED' || rotated.p_code === 'SESSION_REVOKED' ? 403 : 401;
      throw new AppError(status, rotated.p_code, 'Phiên đăng nhập không hợp lệ hoặc đã bị thu hồi');
    }

    const account = await authRepository.findAccountById(rotated.p_mataikhoan);
    if (!account) {
      throw new AppError(401, 'ACCOUNT_NOT_FOUND', 'Tài khoản không tồn tại');
    }

    const user = buildAuthUserFromAccount(account);
    return {
      accessToken: authService.issueToken(user),
      refreshToken: newRefreshToken,
      sessionId: maPhienMoi,
      profileCompleted: account.vaitro !== ROLES.MEMBER || Boolean(account.mahoivien),
      user: {
        userId: user.userId,
        accountId: account.mataikhoan,
        memberId: account.mahoivien ?? undefined,
        staffId: account.manhanvien ?? undefined,
        role: user.role,
        branchId: user.branchId,
        branchName: account.cn_tenchinhanh ?? undefined,
        displayName: user.displayName ?? account.email,
      },
    };
  },

  async logout(input: LogoutInput): Promise<{ revoked: boolean }> {
    if (input.sessionId) {
      await authRepository.revokeSessionById(input.sessionId, 'LOGOUT');
      return { revoked: true };
    }
    if (input.refreshToken) {
      await authRepository.revokeSessionByRefreshHash(sha256Hex(input.refreshToken), 'LOGOUT');
      return { revoked: true };
    }
    return { revoked: false };
  },

  async forgotPassword(input: ForgotPasswordInput): Promise<{
    accepted: boolean;
    emailServiceConfigured: boolean;
    message: string;
  }> {
    const account = await authRepository.findAccountByEmail(input.email);
    const emailServiceConfigured = isEmailConfigured();

    if (account && account.trangthai !== 'Tạm khóa') {
      const maToken = generateEntityId('PWD', 36);
      const rawToken = generateOpaqueToken(24);
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
      await authRepository.createPasswordResetToken({
        maToken,
        maTaiKhoan: account.mataikhoan,
        tokenHash: sha256Hex(rawToken),
        expiresAt,
      });
      if (emailServiceConfigured) {
        await sendMail({
          to: account.email,
          subject: '[FitnessLife] Mã đặt lại mật khẩu',
          text: `Mã đặt lại mật khẩu của bạn là: ${rawToken} (hiệu lực 1 giờ).`,
          html: `<p>Bạn đã yêu cầu đặt lại mật khẩu tại <strong>FitnessLife</strong>.</p><p>Mã xác thực của bạn là: <code style="font-size:16px;font-weight:bold;">${rawToken}</code></p><p>Mã có hiệu lực trong 1 giờ.</p>`,
        });
      }
    }

    return {
      accepted: true,
      emailServiceConfigured,
      message: emailServiceConfigured
        ? 'Nếu email tồn tại, hướng dẫn đặt lại mật khẩu đã được gửi.'
        : 'Yêu cầu đặt lại mật khẩu đã được ghi nhận, nhưng dịch vụ gửi email chưa được cấu hình.',
    };
  },

  async resetPassword(input: ResetPasswordInput): Promise<{ reset: boolean }> {
    const result = await authRepository.consumeVerificationToken({
      tokenHash: sha256Hex(input.token),
      loaiToken: 'PASSWORD_RESET',
    });

    if (!result.p_success || !result.p_mataikhoan) {
      const status =
        result.p_code === 'TOKEN_NOT_FOUND'
          ? 404
          : result.p_code === 'TOKEN_ALREADY_USED'
            ? 409
            : result.p_code === 'TOKEN_EXPIRED'
              ? 410
              : 400;
      throw new AppError(status, result.p_code, 'Token đặt lại mật khẩu không hợp lệ hoặc đã hết hạn');
    }

    await authRepository.updatePasswordAndRevokeSessions(
      result.p_mataikhoan,
      hashPassword(input.newPassword),
    );
    return { reset: true };
  },

  async googleLogin(
    idToken: string,
    meta?: { ip?: string | undefined; userAgent?: string | undefined },
  ): Promise<AuthSessionDto> {
    if (!env.GOOGLE_CLIENT_ID) {
      throw new AppError(
        503,
        'OAUTH_NOT_CONFIGURED',
        'Google OAuth chưa được cấu hình (thiếu GOOGLE_CLIENT_ID trên máy chủ)',
      );
    }

    const client = new OAuth2Client(env.GOOGLE_CLIENT_ID);
    let payload;
    try {
      const ticket = await client.verifyIdToken({
        idToken,
        audience: env.GOOGLE_CLIENT_ID,
      });
      payload = ticket.getPayload();
    } catch {
      throw new AppError(401, 'INVALID_GOOGLE_TOKEN', 'Google ID Token không hợp lệ hoặc đã hết hạn');
    }

    const email = payload?.email?.trim().toLowerCase();
    if (!email || !payload?.email_verified) {
      throw new AppError(401, 'GOOGLE_EMAIL_NOT_VERIFIED', 'Tài khoản Google chưa xác thực email');
    }

    let account = await authRepository.findAccountByEmail(email);
    if (!account) {
      const maTaiKhoan = generateEntityId('TK', 25);
      await authRepository.createGoogleMemberAccount({
        maTaiKhoan,
        email,
        passwordHash: hashPassword(generateOpaqueToken(32)),
      });
      account = await authRepository.findAccountById(maTaiKhoan);
      if (!account) {
        throw new AppError(500, 'ACCOUNT_CREATION_FAILED', 'Không thể tạo tài khoản từ Google');
      }
    } else if (account.trangthai === 'Tạm khóa') {
      throw new AppError(403, 'ACCOUNT_DISABLED', 'Tài khoản của bạn đã bị tạm khóa');
    } else if (!account.emaildaxacthuc || account.trangthai === 'Chờ xác thực') {
      await authRepository.activateGoogleVerifiedAccount(account.mataikhoan);
      account = (await authRepository.findAccountById(account.mataikhoan)) ?? account;
    }

    return createSessionForAccount(account, meta);
  },

  async authenticateKioskDevice(input: KioskAuthInput): Promise<AuthSessionDto> {
    const device = await authRepository.findKioskDevice(input.maThietBi);
    if (!device || !verifyPassword(input.deviceSecret, device.devicesecrethash)) {
      throw new AppError(401, 'INVALID_KIOSK_CREDENTIALS', 'Thông tin xác thực thiết bị Kiosk không hợp lệ');
    }

    if (device.trangthai !== 'Hoạt động') {
      throw new AppError(403, 'KIOSK_DISABLED', 'Thiết bị Kiosk đang bị vô hiệu hóa');
    }

    if (device.cn_trangthai !== 'Đang hoạt động') {
      throw new AppError(403, 'BRANCH_INACTIVE', 'Chi nhánh của thiết bị Kiosk hiện không hoạt động');
    }

    await authRepository.touchKioskActivity(device.mathietbi);

    const user: AuthUser = {
      userId: device.mathietbi,
      role: ROLES.KIOSK,
      branchId: device.machinhanh,
      displayName: device.tenthietbi,
    };

    return {
      accessToken: authService.issueToken(user),
      user: {
        userId: device.mathietbi,
        role: ROLES.KIOSK,
        branchId: device.machinhanh,
        branchName: device.tenchinhanh,
        displayName: device.tenthietbi,
      },
    };
  },

  issueToken(user: AuthUser): string {
    const signOptions: jwt.SignOptions = {
      expiresIn: env.JWT_EXPIRES_IN as NonNullable<jwt.SignOptions['expiresIn']>,
    };
    return jwt.sign(
      {
        sub: user.userId,
        accountId: user.accountId,
        memberId: user.memberId,
        staffId: user.staffId,
        role: user.role,
        branchId: user.branchId,
        displayName: user.displayName,
      },
      env.JWT_SECRET,
      signOptions,
    );
  },
};
