import type { Request, Response } from 'express';
import type { ApiSuccessResponse } from '../../types/api.types.js';
import type { AuthUser } from '../../types/auth.types.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { authService } from './auth.service.js';
import type { AuthSessionDto, LoginInput } from './auth.types.js';

export const authController = {
  login: asyncHandler(async (req: Request, res: Response<ApiSuccessResponse<AuthSessionDto>>) => {
    const payload = req.body as LoginInput;
    const session = await authService.login(payload);
    res.status(200).json({
      success: true,
      data: session,
    });
  }),

  me: asyncHandler(async (req: Request, res: Response<ApiSuccessResponse<AuthUser | undefined>>) => {
    res.status(200).json({
      success: true,
      data: req.user,
    });
  }),
};

