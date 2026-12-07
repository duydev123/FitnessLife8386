import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import type { AuthUser } from '../../types/auth.types.js';
import { AppError } from '../../utils/appError.js';
import type { AuthSessionDto, LoginInput } from './auth.types.js';

export const authService = {
  async login(_input: LoginInput): Promise<AuthSessionDto> {
    // Phase 1 scaffold: credential verification against HOI_VIEN / NHAN_VIEN
    // will be wired in the authentication implementation phase.
    throw new AppError(
      501,
      'NOT_IMPLEMENTED',
      'Authentication endpoint is scaffolded for Phase 2 implementation',
    );
  },

  issueToken(user: AuthUser): string {
    const signOptions: jwt.SignOptions = {
      expiresIn: env.JWT_EXPIRES_IN as NonNullable<jwt.SignOptions['expiresIn']>,
    };
    return jwt.sign(
      {
        sub: user.userId,
        role: user.role,
        branchId: user.branchId,
        displayName: user.displayName,
      },
      env.JWT_SECRET,
      signOptions,
    );
  },
};
