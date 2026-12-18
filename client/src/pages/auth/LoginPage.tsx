import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dumbbell,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ROLE_HOME_ROUTES } from '../../config/roles';
import { useAuth } from '../../hooks/useAuth';
import { authApi } from '../../services/authApi';
import { ApiClientError } from '../../types/api.types';
import { ROLES } from '../../types/auth.types';

type AuthState = 'login' | 'register' | 'verify' | 'forgot' | 'reset' | 'kiosk';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: Record<string, string | number>,
          ) => void;
        };
      };
    };
  }
}

const STATE_HEADINGS: Record<AuthState, { title: string; subtitle: string }> = {
  login: {
    title: 'Đăng nhập',
    subtitle: 'Nhập thông tin tài khoản của bạn để truy cập hệ thống.',
  },
  register: {
    title: 'Đăng ký',
    subtitle: 'Tạo tài khoản hội viên mới để quản lý gói tập và đặt lịch PT.',
  },
  verify: {
    title: 'Xác thực email',
    subtitle: 'Nhập mã token xác thực email để kích hoạt tài khoản hội viên.',
  },
  forgot: {
    title: 'Quên mật khẩu',
    subtitle: 'Nhập email đã đăng ký để nhận hướng dẫn đặt lại mật khẩu.',
  },
  reset: {
    title: 'Đặt lại mật khẩu',
    subtitle: 'Nhập mã xác thực và mật khẩu mới cho tài khoản của bạn.',
  },
  kiosk: {
    title: 'Đăng nhập thiết bị Kiosk',
    subtitle: 'Nhập mã thiết bị và mã bí mật để mở màn hình tự động tại chi nhánh.',
  },
};

function GoogleLogo() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

export function LoginPage() {
  const { setSession } = useAuth();
  const navigate = useNavigate();

  const [authState, setAuthState] = useState<AuthState>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regAgreed, setRegAgreed] = useState(true);
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirm, setShowRegConfirm] = useState(false);

  const [verifyToken, setVerifyToken] = useState('');
  const [resendEmail, setResendEmail] = useState('');
  const [resendingVerification, setResendingVerification] = useState(false);
  const [unverifiedPrompt, setUnverifiedPrompt] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [kioskDeviceId, setKioskDeviceId] = useState('KIOSK-CN01-01');
  const [kioskSecret, setKioskSecret] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();

  function switchState(next: AuthState) {
    setAuthState(next);
    setError(null);
    setInfoMessage(null);
    setUnverifiedPrompt(false);
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setInfoMessage(null);
    setUnverifiedPrompt(false);
    try {
      const res = await authApi.login({ identifier: identifier.trim(), password });
      if (rememberMe) {
        localStorage.setItem('fl_remember_identifier', identifier.trim());
      } else {
        localStorage.removeItem('fl_remember_identifier');
      }
      setSession(res.data);
      if (res.data.user.role === ROLES.MEMBER && res.data.profileCompleted === false) {
        navigate('/complete-profile');
      } else {
        navigate(ROLE_HOME_ROUTES[res.data.user.role]);
      }
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'EMAIL_NOT_VERIFIED') {
        setUnverifiedPrompt(true);
        if (identifier.includes('@')) {
          setResendEmail(identifier.trim());
        }
      }
      setError(err instanceof ApiClientError ? err.message : 'Đăng nhập thất bại');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResendVerification(e: FormEvent) {
    e.preventDefault();
    if (!resendEmail.trim()) return;
    setResendingVerification(true);
    setError(null);
    setInfoMessage(null);
    try {
      const res = await authApi.resendVerification({ email: resendEmail.trim() });
      setInfoMessage(res.data.message);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Không thể gửi lại mã xác thực');
    } finally {
      setResendingVerification(false);
    }
  }

  async function handleRegister(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (regPassword.length < 8) {
      setError('Mật khẩu phải có ít nhất 8 ký tự.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setError('Mật khẩu xác nhận không trùng khớp.');
      return;
    }
    if (!regAgreed) {
      setError('Vui lòng đồng ý với Điều khoản sử dụng và Chính sách bảo mật.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authApi.register({ email: regEmail.trim(), password: regPassword });
      setInfoMessage(res.data.message);
      setRegPassword('');
      setRegConfirmPassword('');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Đăng ký thất bại');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyEmail(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setInfoMessage(null);
    try {
      await authApi.verifyEmail({ token: verifyToken.trim() });
      setInfoMessage('Xác thực email thành công. Bạn có thể đăng nhập ngay.');
      setVerifyToken('');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Mã xác thực không hợp lệ');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleForgot(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setInfoMessage(null);
    try {
      const res = await authApi.forgotPassword({ email: forgotEmail.trim() });
      setInfoMessage(res.data.message);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Không thể gửi yêu cầu');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReset(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    if (resetNewPassword.length < 8) {
      setError('Mật khẩu mới phải có ít nhất 8 ký tự.');
      return;
    }
    if (resetNewPassword !== resetConfirmPassword) {
      setError('Xác nhận mật khẩu mới chưa trùng khớp.');
      return;
    }

    setSubmitting(true);
    try {
      await authApi.resetPassword({ token: resetToken.trim(), newPassword: resetNewPassword });
      setInfoMessage('Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.');
      setResetToken('');
      setResetNewPassword('');
      setResetConfirmPassword('');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Không thể đặt lại mật khẩu');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleKioskLogin(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setInfoMessage(null);
    if (!kioskDeviceId.trim() || !kioskSecret) {
      setError('Vui lòng nhập mã thiết bị Kiosk và mã bí mật.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authApi.kioskLogin({
        maThietBi: kioskDeviceId.trim(),
        deviceSecret: kioskSecret,
      });
      setSession(res.data);
      navigate('/kiosk');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Không thể đăng nhập thiết bị Kiosk');
    } finally {
      setSubmitting(false);
    }
  }

  useEffect(() => {
    if (authState !== 'login' || !googleClientId || !googleBtnRef.current) {
      return;
    }

    let cancelled = false;
    let attempts = 0;

    function initGoogleButton() {
      if (cancelled || !googleBtnRef.current) return;
      const gsi = window.google?.accounts?.id;
      if (!gsi) {
        if (attempts < 20) {
          attempts += 1;
          window.setTimeout(initGoogleButton, 150);
        }
        return;
      }

      gsi.initialize({
        client_id: googleClientId!,
        callback: async (response) => {
          if (!response.credential) {
            setError('Không nhận được Google ID Token');
            return;
          }
          setSubmitting(true);
          setError(null);
          setInfoMessage(null);
          try {
            const res = await authApi.googleLogin(response.credential);
            setSession(res.data);
            if (res.data.user.role === ROLES.MEMBER && res.data.profileCompleted === false) {
              navigate('/complete-profile');
            } else {
              navigate(ROLE_HOME_ROUTES[res.data.user.role]);
            }
          } catch (err) {
            setError(
              err instanceof ApiClientError
                ? err.message
                : 'Đăng nhập Google thất bại',
            );
          } finally {
            setSubmitting(false);
          }
        },
      });

      googleBtnRef.current.innerHTML = '';
      gsi.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        text: 'signin_with',
        shape: 'rectangular',
        width: googleBtnRef.current.offsetWidth || 360,
      });
    }

    initGoogleButton();
    return () => {
      cancelled = true;
    };
  }, [authState, googleClientId, navigate, setSession]);

  function handleGoogleFallbackClick() {
    setError('Chưa cấu hình VITE_GOOGLE_CLIENT_ID trên client (.env)');
    setInfoMessage(null);
  }

  const meta = STATE_HEADINGS[authState];
  const isPrimaryTab = authState === 'login' || authState === 'register';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#FFFFFF] text-[#242424]">
      {/* Left Panel: Brand, Welcome Message, Monochrome Photograph */}
      <section
        aria-label="Giới thiệu FitnessLife"
        className="lg:w-1/2 bg-[#FAFAFA] border-b lg:border-b-0 lg:border-r border-[#E5E7EB] p-5 sm:p-6 lg:p-8 flex flex-col justify-between gap-4 lg:gap-6 lg:min-h-screen"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#242424] text-[#FFFFFF] flex items-center justify-center">
            <Dumbbell size={18} aria-hidden="true" />
          </div>
          <span className="text-[16px] leading-6 font-semibold tracking-[-0.2px] text-[#171717]">
            FitnessLife
          </span>
        </div>

        <div className="flex flex-col gap-4 lg:gap-6 my-auto w-full max-w-lg mx-auto">
          <div className="flex flex-col gap-1.5 lg:gap-2">
            <h1 className="text-[20px] sm:text-[24px] leading-7 sm:leading-8 font-semibold tracking-[-0.5px] text-[#171717]">
              Chào mừng trở lại FitnessLife
            </h1>
            <p className="text-[13px] sm:text-[14px] leading-5 text-[#676B75]">
              Nền tảng quản lý vận hành phòng tập, lịch huấn luyện và hội viên đồng bộ trên toàn hệ thống.
            </p>
          </div>

          <div className="hidden lg:block rounded-xl overflow-hidden border border-[#E5E7EB] bg-[#FFFFFF]">
            <img
              src="/images/fitness_facility_mono.jpg"
              alt="Không gian phòng tập FitnessLife tối giản đơn sắc"
              className="w-full aspect-[4/5] max-h-[540px] object-cover grayscale"
            />
          </div>
        </div>

        <p className="hidden lg:block text-[13px] leading-[18px] text-[#676B75] m-0">
          © 2026 FitnessLife Vietnam
        </p>
      </section>

      {/* Right Panel: Unified Interactive Authentication Form (420px) */}
      <main className="lg:w-1/2 bg-[#FFFFFF] p-6 lg:p-8 flex flex-col items-center justify-center lg:min-h-screen lg:overflow-y-auto">
        <div className="w-full max-w-[420px] my-auto flex flex-col gap-5">
          {isPrimaryTab ? (
            <div
              role="tablist"
              aria-label="Chuyển đổi đăng nhập và đăng ký"
              className="flex items-center border-b border-[#E5E7EB] gap-6"
            >
              <button
                type="button"
                role="tab"
                aria-selected={authState === 'login'}
                onClick={() => switchState('login')}
                className={`pb-2.5 border-b-2 text-[14px] leading-5 font-medium transition-colors ${
                  authState === 'login'
                    ? 'border-[#242424] text-[#242424]'
                    : 'border-transparent text-[#676B75] hover:text-[#242424]'
                }`}
              >
                Đăng nhập
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authState === 'register'}
                onClick={() => switchState('register')}
                className={`pb-2.5 border-b-2 text-[14px] leading-5 font-medium transition-colors ${
                  authState === 'register'
                    ? 'border-[#242424] text-[#242424]'
                    : 'border-transparent text-[#676B75] hover:text-[#242424]'
                }`}
              >
                Đăng ký
              </button>
            </div>
          ) : (
            <div>
              <button
                type="button"
                onClick={() => switchState('login')}
                className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#676B75] hover:text-[#242424] transition-colors"
              >
                <ArrowLeft size={15} aria-hidden="true" />
                <span>Quay lại đăng nhập</span>
              </button>
            </div>
          )}

          <header className="flex flex-col gap-1">
            <h2 className="m-0 text-[28px] leading-9 font-semibold tracking-[-0.5px] text-[#242424]">
              {meta.title}
            </h2>
            <p className="m-0 text-[14px] leading-5 text-[#676B75]">{meta.subtitle}</p>
          </header>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 rounded-lg border border-[#E40014] bg-[#FEF2F2] text-[#991B1B]"
            >
              <AlertCircle size={16} className="shrink-0 mt-0.5 text-[#E40014]" aria-hidden="true" />
              <div className="flex flex-col gap-1">
                <p className="m-0 text-[13px] leading-[18px]">{error}</p>
                {unverifiedPrompt && (
                  <button
                    type="button"
                    onClick={() => switchState('verify')}
                    className="self-start text-[12px] font-semibold underline text-[#991B1B] hover:opacity-80"
                  >
                    Xác thực tài khoản ngay
                  </button>
                )}
              </div>
            </div>
          )}

          {infoMessage && (
            <div
              role="status"
              className="flex items-start gap-2.5 p-3 rounded-lg border border-[#15803D] bg-[#F0FDF4] text-[#166534]"
            >
              <CheckCircle2 size={16} className="shrink-0 mt-0.5 text-[#15803D]" aria-hidden="true" />
              <div className="flex flex-col gap-1">
                <p className="m-0 text-[13px] leading-[18px]">{infoMessage}</p>
                {authState === 'register' && (
                  <button
                    type="button"
                    onClick={() => switchState('verify')}
                    className="self-start text-[12px] font-medium underline text-[#166534] hover:opacity-80"
                  >
                    Nhập mã xác thực email
                  </button>
                )}
                {authState === 'forgot' && (
                  <button
                    type="button"
                    onClick={() => switchState('reset')}
                    className="self-start text-[12px] font-medium underline text-[#166534] hover:opacity-80"
                  >
                    Tôi đã có mã đặt lại mật khẩu
                  </button>
                )}
              </div>
            </div>
          )}

          {authState === 'login' && (
            <form onSubmit={handleLogin} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="login-email" className="text-[14px] leading-5 font-medium text-[#242424]">
                  Tên đăng nhập hoặc email
                </label>
                <div className="relative flex items-center">
                  <span aria-hidden="true" className="absolute left-3 text-[#676B75] pointer-events-none">
                    <User size={16} />
                  </span>
                  <input
                    id="login-email"
                    aria-label="Email"
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Nhập tên đăng nhập hoặc email"
                    autoComplete="username"
                    required
                    className="w-full h-12 pl-10 pr-3 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] text-[#242424] text-[14px] placeholder:text-[#676B75] focus:outline-none focus:border-[#242424] focus:ring-1 focus:ring-[#9CA3AF] transition-colors"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="login-password" className="text-[14px] leading-5 font-medium text-[#242424]">
                    Mật khẩu
                  </label>
                  <button
                    type="button"
                    onClick={() => switchState('forgot')}
                    className="text-[12px] leading-4 font-medium text-[#676B75] hover:text-[#242424] transition-colors"
                  >
                    Quên mật khẩu?
                  </button>
                </div>
                <div className="relative flex items-center">
                  <span aria-hidden="true" className="absolute left-3 text-[#676B75] pointer-events-none">
                    <Lock size={16} />
                  </span>
                  <input
                    id="login-password"
                    aria-label="Mật khẩu"
                    type={showLoginPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Nhập mật khẩu"
                    autoComplete="current-password"
                    required
                    className="w-full h-12 pl-10 pr-11 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] text-[#242424] text-[14px] placeholder:text-[#676B75] focus:outline-none focus:border-[#242424] focus:ring-1 focus:ring-[#9CA3AF] transition-colors"
                  />
                  <button
                    type="button"
                    aria-label={showLoginPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    className="absolute right-2.5 p-1.5 rounded text-[#676B75] hover:text-[#242424]"
                  >
                    {showLoginPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-[#E5E7EB] text-[#242424] focus:ring-[#9CA3AF]"
                />
                <span className="text-[14px] text-[#676B75]">Ghi nhớ đăng nhập</span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 inline-flex items-center justify-center gap-2 px-4 rounded-lg bg-[#242424] text-[#FFFFFF] text-[14px] font-medium hover:opacity-90 disabled:opacity-60 transition-opacity"
              >
                <span>{submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>

              <div className="relative flex items-center" role="separator">
                <div className="flex-grow border-t border-[#E5E7EB]" />
                <span className="shrink-0 px-3 text-[13px] text-[#676B75] bg-[#FFFFFF]">
                  Hoặc tiếp tục với
                </span>
                <div className="flex-grow border-t border-[#E5E7EB]" />
              </div>

              {googleClientId ? (
                <div ref={googleBtnRef} className="w-full min-h-[44px] flex justify-center" />
              ) : (
                <button
                  type="button"
                  onClick={handleGoogleFallbackClick}
                  className="w-full h-12 inline-flex items-center justify-center gap-2 px-4 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] text-[#242424] text-[14px] font-medium hover:bg-[#F3F4F6] transition-colors"
                >
                  <GoogleLogo />
                  <span>Đăng nhập bằng Google</span>
                </button>
              )}

              <p className="text-center text-[14px] text-[#676B75] m-0">
                Chưa có tài khoản?{' '}
                <button
                  type="button"
                  onClick={() => switchState('register')}
                  className="font-semibold text-[#242424] hover:underline"
                >
                  Đăng ký ngay
                </button>
                {' · '}
                <button
                  type="button"
                  onClick={() => switchState('verify')}
                  className="font-medium text-[#242424] hover:underline"
                >
                  Xác thực email
                </button>
              </p>
              <p className="text-center text-[13px] text-[#676B75] m-0">
                <button
                  type="button"
                  onClick={() => switchState('kiosk')}
                  className="font-medium text-[#242424] hover:underline"
                >
                  Đăng nhập thiết bị Kiosk
                </button>
              </p>
            </form>
          )}

          {authState === 'register' && (
            <form onSubmit={handleRegister} className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1">
                <label htmlFor="reg-email" className="text-[13px] font-medium text-[#242424]">
                  Email
                </label>
                <input
                  id="reg-email"
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="name@example.com"
                  autoComplete="email"
                  required
                  className="w-full h-11 px-3 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] text-[#242424] text-[14px] placeholder:text-[#676B75] focus:outline-none focus:border-[#242424] focus:ring-1 focus:ring-[#9CA3AF]"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="reg-password" className="text-[13px] font-medium text-[#242424]">
                  Mật khẩu
                </label>
                <div className="relative flex items-center">
                  <input
                    id="reg-password"
                    type={showRegPassword ? 'text' : 'password'}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Tối thiểu 8 ký tự"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    className="w-full h-11 pl-3 pr-11 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] text-[#242424] text-[14px] placeholder:text-[#676B75] focus:outline-none focus:border-[#242424] focus:ring-1 focus:ring-[#9CA3AF]"
                  />
                  <button
                    type="button"
                    aria-label={showRegPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    onClick={() => setShowRegPassword((prev) => !prev)}
                    className="absolute right-2.5 p-1.5 rounded text-[#676B75] hover:text-[#242424]"
                  >
                    {showRegPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="reg-confirm-password" className="text-[13px] font-medium text-[#242424]">
                  Xác nhận mật khẩu
                </label>
                <div className="relative flex items-center">
                  <input
                    id="reg-confirm-password"
                    type={showRegConfirm ? 'text' : 'password'}
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu"
                    autoComplete="new-password"
                    required
                    className="w-full h-11 pl-3 pr-11 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] text-[#242424] text-[14px] placeholder:text-[#676B75] focus:outline-none focus:border-[#242424] focus:ring-1 focus:ring-[#9CA3AF]"
                  />
                  <button
                    type="button"
                    aria-label={showRegConfirm ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    onClick={() => setShowRegConfirm((prev) => !prev)}
                    className="absolute right-2.5 p-1.5 rounded text-[#676B75] hover:text-[#242424]"
                  >
                    {showRegConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <label className="inline-flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={regAgreed}
                  onChange={(e) => setRegAgreed(e.target.checked)}
                  className="mt-1 rounded border-[#E5E7EB] text-[#242424] focus:ring-[#9CA3AF]"
                />
                <span className="text-[13px] leading-[18px] text-[#676B75]">
                  Tôi đồng ý với <span className="font-medium text-[#242424]">Điều khoản sử dụng</span> và{' '}
                  <span className="font-medium text-[#242424]">Chính sách bảo mật</span> dành cho hội viên FitnessLife.
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 inline-flex items-center justify-center gap-2 px-4 rounded-lg bg-[#242424] text-[#FFFFFF] text-[14px] font-medium hover:opacity-90 disabled:opacity-60 transition-opacity"
              >
                <span>{submitting ? 'Đang xử lý...' : 'Đăng ký tài khoản'}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>

              <div className="relative flex items-center" role="separator">
                <div className="flex-grow border-t border-[#E5E7EB]" />
                <span className="shrink-0 px-3 text-[13px] text-[#676B75] bg-[#FFFFFF]">
                  Hoặc tiếp tục với
                </span>
                <div className="flex-grow border-t border-[#E5E7EB]" />
              </div>

              {googleClientId ? (
                <div ref={googleBtnRef} className="w-full min-h-[44px] flex justify-center" />
              ) : (
                <button
                  type="button"
                  onClick={handleGoogleFallbackClick}
                  className="w-full h-12 inline-flex items-center justify-center gap-2 px-4 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] text-[#242424] text-[14px] font-medium hover:bg-[#F3F4F6] transition-colors"
                >
                  <GoogleLogo />
                  <span>Đăng nhập bằng Google</span>
                </button>
              )}

              <p className="text-center text-[14px] text-[#676B75] m-0">
                Đã có tài khoản?{' '}
                <button
                  type="button"
                  onClick={() => switchState('login')}
                  className="font-semibold text-[#242424] hover:underline"
                >
                  Đăng nhập
                </button>
              </p>
            </form>
          )}

          {authState === 'verify' && (
            <div className="flex flex-col gap-5">
              <form onSubmit={handleVerifyEmail} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="verify-token" className="text-[14px] font-medium text-[#242424]">
                    Mã xác thực email
                  </label>
                  <input
                    id="verify-token"
                    type="text"
                    value={verifyToken}
                    onChange={(e) => setVerifyToken(e.target.value)}
                    placeholder="Nhập mã token xác thực"
                    required
                    className="w-full h-12 px-3 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] text-[#242424] font-mono text-[14px] placeholder:text-[#676B75] focus:outline-none focus:border-[#242424] focus:ring-1 focus:ring-[#9CA3AF]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 inline-flex items-center justify-center gap-2 px-4 rounded-lg bg-[#242424] text-[#FFFFFF] text-[14px] font-medium hover:opacity-90 disabled:opacity-60"
                >
                  <span>{submitting ? 'Đang xác thực...' : 'Xác thực'}</span>
                </button>
              </form>

              <form
                onSubmit={handleResendVerification}
                className="pt-4 border-t border-[#E5E7EB] flex flex-col gap-2.5"
              >
                <p className="m-0 text-[13px] font-medium text-[#676B75]">
                  Chưa nhận được mã hoặc mã đã hết hạn?
                </p>
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={resendEmail}
                    onChange={(e) => setResendEmail(e.target.value)}
                    placeholder="Nhập email đã đăng ký"
                    required
                    className="flex-1 h-10 px-3 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] text-[#242424] text-[13px] placeholder:text-[#676B75] focus:outline-none focus:border-[#242424] focus:ring-1 focus:ring-[#9CA3AF]"
                  />
                  <button
                    type="submit"
                    disabled={resendingVerification}
                    className="h-10 px-3.5 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] text-[#242424] text-[13px] font-medium hover:bg-[#F3F4F6] disabled:opacity-60 whitespace-nowrap"
                  >
                    {resendingVerification ? 'Đang gửi...' : 'Gửi lại mã'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {authState === 'forgot' && (
            <form onSubmit={handleForgot} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="forgot-email" className="text-[14px] font-medium text-[#242424]">
                  Email tài khoản
                </label>
                <div className="relative flex items-center">
                  <span aria-hidden="true" className="absolute left-3 text-[#676B75] pointer-events-none">
                    <Mail size={16} />
                  </span>
                  <input
                    id="forgot-email"
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="Nhập email đã đăng ký"
                    autoComplete="email"
                    required
                    className="w-full h-12 pl-10 pr-3 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] text-[#242424] text-[14px] placeholder:text-[#676B75] focus:outline-none focus:border-[#242424] focus:ring-1 focus:ring-[#9CA3AF]"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 inline-flex items-center justify-center gap-2 px-4 rounded-lg bg-[#242424] text-[#FFFFFF] text-[14px] font-medium hover:opacity-90 disabled:opacity-60"
              >
                <span>{submitting ? 'Đang gửi...' : 'Gửi yêu cầu đặt lại mật khẩu'}</span>
              </button>
            </form>
          )}

          {authState === 'reset' && (
            <form onSubmit={handleReset} className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1">
                <label htmlFor="reset-token" className="text-[13px] font-medium text-[#242424]">
                  Mã xác thực
                </label>
                <input
                  id="reset-token"
                  type="text"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  placeholder="Nhập mã xác thực"
                  required
                  className="w-full h-11 px-3 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] text-[#242424] font-mono text-[14px] focus:outline-none focus:border-[#242424] focus:ring-1 focus:ring-[#9CA3AF]"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="reset-new-password" className="text-[13px] font-medium text-[#242424]">
                  Mật khẩu mới
                </label>
                <input
                  id="reset-new-password"
                  type="password"
                  value={resetNewPassword}
                  onChange={(e) => setResetNewPassword(e.target.value)}
                  placeholder="Tối thiểu 8 ký tự"
                  minLength={8}
                  required
                  className="w-full h-11 px-3 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] text-[#242424] text-[14px] focus:outline-none focus:border-[#242424] focus:ring-1 focus:ring-[#9CA3AF]"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="reset-confirm-password" className="text-[13px] font-medium text-[#242424]">
                  Xác nhận mật khẩu mới
                </label>
                <input
                  id="reset-confirm-password"
                  type="password"
                  value={resetConfirmPassword}
                  onChange={(e) => setResetConfirmPassword(e.target.value)}
                  placeholder="Nhập lại mật khẩu mới"
                  required
                  className="w-full h-11 px-3 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] text-[#242424] text-[14px] focus:outline-none focus:border-[#242424] focus:ring-1 focus:ring-[#9CA3AF]"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 inline-flex items-center justify-center gap-2 px-4 rounded-lg bg-[#242424] text-[#FFFFFF] text-[14px] font-medium hover:opacity-90 disabled:opacity-60"
              >
                <span>{submitting ? 'Đang cập nhật...' : 'Đặt lại mật khẩu'}</span>
              </button>
            </form>
          )}

          {authState === 'kiosk' && (
            <form onSubmit={handleKioskLogin} className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1">
                <label htmlFor="kiosk-device-id" className="text-[13px] font-medium text-[#242424]">
                  Mã thiết bị Kiosk
                </label>
                <input
                  id="kiosk-device-id"
                  type="text"
                  value={kioskDeviceId}
                  onChange={(e) => setKioskDeviceId(e.target.value)}
                  placeholder="Ví dụ: KIOSK-CN01-01"
                  required
                  className="w-full h-11 px-3 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] text-[#242424] font-mono text-[14px] focus:outline-none focus:border-[#242424] focus:ring-1 focus:ring-[#9CA3AF]"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="kiosk-secret" className="text-[13px] font-medium text-[#242424]">
                  Mã bí mật thiết bị
                </label>
                <input
                  id="kiosk-secret"
                  type="password"
                  value={kioskSecret}
                  onChange={(e) => setKioskSecret(e.target.value)}
                  placeholder="Nhập mã bí mật thiết bị Kiosk"
                  required
                  className="w-full h-11 px-3 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] text-[#242424] text-[14px] focus:outline-none focus:border-[#242424] focus:ring-1 focus:ring-[#9CA3AF]"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 inline-flex items-center justify-center gap-2 px-4 rounded-lg bg-[#242424] text-[#FFFFFF] text-[14px] font-medium hover:opacity-90 disabled:opacity-60"
              >
                <span>{submitting ? 'Đang kết nối...' : 'Mở màn hình Kiosk'}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
              <p className="text-center text-[13px] text-[#676B75] m-0">
                <button
                  type="button"
                  onClick={() => switchState('login')}
                  className="font-medium text-[#242424] hover:underline"
                >
                  Quay lại đăng nhập tài khoản
                </button>
              </p>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
