import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { authRateLimiters } from '../../middleware/authRateLimit.middleware.js';
import { requireRole } from '../../middleware/rbac.middleware.js';
import { validateRequest } from '../../middleware/validate.middleware.js';
import { ROLES } from '../../types/roles.js';
import { authController } from './auth.controller.js';
import {
  completeProfileSchema,
  forgotPasswordSchema,
  googleLoginSchema,
  kioskAuthSchema,
  loginSchema,
  logoutSchema,
  refreshTokenSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from './auth.schema.js';

export const authRouter = Router();

authRouter.post(
  '/register',
  authRateLimiters.register,
  validateRequest({ body: registerSchema }),
  authController.register,
);
authRouter.post(
  '/verify-email',
  authRateLimiters.verifyEmail,
  validateRequest({ body: verifyEmailSchema }),
  authController.verifyEmail,
);
authRouter.post(
  '/resend-verification',
  authRateLimiters.verifyEmail,
  validateRequest({ body: forgotPasswordSchema }),
  authController.resendVerification,
);
authRouter.post(
  '/complete-profile',
  requireAuth,
  requireRole(ROLES.MEMBER),
  validateRequest({ body: completeProfileSchema }),
  authController.completeProfile,
);
authRouter.post(
  '/login',
  authRateLimiters.login,
  validateRequest({ body: loginSchema }),
  authController.login,
);
authRouter.post(
  '/refresh',
  authRateLimiters.refresh,
  validateRequest({ body: refreshTokenSchema }),
  authController.refresh,
);
authRouter.post(
  '/logout',
  authRateLimiters.refresh,
  validateRequest({ body: logoutSchema }),
  authController.logout,
);
authRouter.post(
  '/forgot-password',
  authRateLimiters.forgotPassword,
  validateRequest({ body: forgotPasswordSchema }),
  authController.forgotPassword,
);
authRouter.post(
  '/reset-password',
  authRateLimiters.resetPassword,
  validateRequest({ body: resetPasswordSchema }),
  authController.resetPassword,
);
authRouter.post(
  '/google',
  authRateLimiters.login,
  validateRequest({ body: googleLoginSchema }),
  authController.googleLogin,
);
authRouter.post(
  '/kiosk-login',
  authRateLimiters.kioskLogin,
  validateRequest({ body: kioskAuthSchema }),
  authController.kioskLogin,
);
authRouter.get('/me', requireAuth, authController.me);
