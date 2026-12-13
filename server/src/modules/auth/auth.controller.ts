import type { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { authService } from './auth.service.js';
import type {
  CompleteProfileInput,
  ForgotPasswordInput,
  KioskAuthInput,
  LoginInput,
  LogoutInput,
  RefreshTokenInput,
  RegisterInput,
  ResetPasswordInput,
  VerifyEmailInput,
} from './auth.types.js';

export const authController = {
  register: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.registerMember(req.body as RegisterInput);
    res.status(201).json({ success: true, data: result });
  }),

  verifyEmail: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.verifyEmail(req.body as VerifyEmailInput);
    res.status(200).json({ success: true, data: result });
  }),

  resendVerification: asyncHandler(async (req: Request, res: Response) => {
    const { email } = req.body as ForgotPasswordInput;
    const result = await authService.resendVerification(email);
    res.status(200).json({ success: true, data: result });
  }),

  completeProfile: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.completeMemberProfile(
      req.user!,
      req.body as CompleteProfileInput,
    );
    res.status(200).json({ success: true, data: result });
  }),

  login: asyncHandler(async (req: Request, res: Response) => {
    const session = await authService.login(req.body as LoginInput, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    res.status(200).json({ success: true, data: session });
  }),

  refresh: asyncHandler(async (req: Request, res: Response) => {
    const session = await authService.refresh(req.body as RefreshTokenInput, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    res.status(200).json({ success: true, data: session });
  }),

  logout: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.logout(req.body as LogoutInput);
    res.status(200).json({ success: true, data: result });
  }),

  forgotPassword: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.forgotPassword(req.body as ForgotPasswordInput);
    res.status(200).json({ success: true, data: result });
  }),

  resetPassword: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.resetPassword(req.body as ResetPasswordInput);
    res.status(200).json({ success: true, data: result });
  }),

  googleLogin: asyncHandler(async (req: Request, res: Response) => {
    const { idToken } = req.body as { idToken: string };
    const session = await authService.googleLogin(idToken, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });
    res.status(200).json({ success: true, data: session });
  }),

  kioskLogin: asyncHandler(async (req: Request, res: Response) => {
    const session = await authService.authenticateKioskDevice(req.body as KioskAuthInput);
    res.status(200).json({ success: true, data: session });
  }),

  me: asyncHandler(async (req: Request, res: Response) => {
    res.status(200).json({ success: true, data: req.user });
  }),
};
