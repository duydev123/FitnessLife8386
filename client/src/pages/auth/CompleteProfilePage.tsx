import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Dumbbell, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { authApi } from '../../services/authApi';
import { authStorage } from '../../services/authStorage';
import { ApiClientError } from '../../types/api.types';

export function CompleteProfilePage() {
  const { user, setSession, signOut } = useAuth();
  const navigate = useNavigate();

  const [hoTen, setHoTen] = useState(user?.displayName ?? '');
  const [sdt, setSdt] = useState('');
  const [cccd, setCccd] = useState('');
  const [gioiTinh, setGioiTinh] = useState<'Nam' | 'Nữ'>('Nam');
  const [ngaySinh, setNgaySinh] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSuccessMsg(null);

    if (hoTen.trim().length < 2) {
      setError('Họ và tên phải có ít nhất 2 ký tự.');
      return;
    }
    if (!/^0[0-9]{9,10}$/.test(sdt.trim())) {
      setError('Số điện thoại phải bắt đầu bằng 0 và gồm 10–11 chữ số.');
      return;
    }
    if (!/^[0-9]{12}$/.test(cccd.trim())) {
      setError('Số CCCD phải gồm đúng 12 chữ số.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ngaySinh)) {
      setError('Vui lòng chọn ngày sinh hợp lệ.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authApi.completeProfile({
        hoTen: hoTen.trim(),
        sdt: sdt.trim(),
        cccd: cccd.trim(),
        gioiTinh,
        ngaySinh,
      });

      const currentSession = authStorage.getSession();
      if (currentSession) {
        setSession({
          ...currentSession,
          accessToken: res.data.accessToken ?? currentSession.accessToken,
          profileCompleted: true,
          user: {
            ...currentSession.user,
            memberId: res.data.maHoiVien,
            displayName: res.data.hoTen,
          },
        });
      }

      setSuccessMsg(`Hoàn thiện hồ sơ thành công (${res.data.maHoiVien}).`);
      navigate('/member', { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Không thể hoàn thiện hồ sơ hội viên. Vui lòng thử lại.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#242424] flex flex-col font-sans antialiased">
      <header className="h-16 px-4 sm:px-6 lg:px-8 border-b border-[#E5E7EB] bg-white flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#242424] text-white flex items-center justify-center shrink-0">
            <Dumbbell className="w-5 h-5" aria-hidden="true" />
          </div>
          <span className="text-[16px] font-semibold tracking-[-0.02em] text-[#242424]">
            FitnessLife
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            signOut();
            navigate('/login');
          }}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#676B75] hover:text-[#242424]"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>Đăng xuất</span>
        </button>
      </header>

      <main className="flex-1 p-4 sm:p-6 flex items-center justify-center">
        <section
          aria-label="Hoàn thiện hồ sơ hội viên"
          className="w-full max-w-[520px] bg-white border border-[#E5E7EB] rounded-lg p-6 sm:p-8 flex flex-col gap-6"
        >
          <div className="flex flex-col gap-1">
            <h1 className="text-[24px] leading-8 font-semibold tracking-[-0.02em] text-[#242424]">
              Hoàn thiện hồ sơ hội viên
            </h1>
            <p className="text-[14px] text-[#676B75]">
              Vui lòng cung cấp đầy đủ thông tin cá nhân để kích hoạt quyền lợi hội viên tại
              FitnessLife.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] text-[#991B1B]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-2.5 text-[13px] text-[#166534]"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="cp-hoten" className="text-[13px] font-medium text-[#242424]">
                Họ và tên <span className="text-[#E40014]">*</span>
              </label>
              <input
                id="cp-hoten"
                type="text"
                required
                value={hoTen}
                onChange={(e) => setHoTen(e.target.value)}
                placeholder="Nguyễn Minh Anh"
                className="w-full h-11 px-3 rounded-lg border border-[#E5E7EB] bg-white text-[14px] text-[#242424] focus:outline-none focus:border-[#242424]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="cp-sdt" className="text-[13px] font-medium text-[#242424]">
                  Số điện thoại <span className="text-[#E40014]">*</span>
                </label>
                <input
                  id="cp-sdt"
                  type="tel"
                  required
                  value={sdt}
                  onChange={(e) => setSdt(e.target.value)}
                  placeholder="0901234567"
                  className="w-full h-11 px-3 rounded-lg border border-[#E5E7EB] bg-white text-[14px] text-[#242424] tabular-nums focus:outline-none focus:border-[#242424]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="cp-cccd" className="text-[13px] font-medium text-[#242424]">
                  Số CCCD (12 chữ số) <span className="text-[#E40014]">*</span>
                </label>
                <input
                  id="cp-cccd"
                  type="text"
                  inputMode="numeric"
                  maxLength={12}
                  required
                  value={cccd}
                  onChange={(e) => setCccd(e.target.value)}
                  placeholder="079200012345"
                  className="w-full h-11 px-3 rounded-lg border border-[#E5E7EB] bg-white text-[14px] text-[#242424] font-mono tabular-nums focus:outline-none focus:border-[#242424]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="cp-gioitinh" className="text-[13px] font-medium text-[#242424]">
                  Giới tính <span className="text-[#E40014]">*</span>
                </label>
                <select
                  id="cp-gioitinh"
                  value={gioiTinh}
                  onChange={(e) => setGioiTinh(e.target.value as 'Nam' | 'Nữ')}
                  className="w-full h-11 px-3 rounded-lg border border-[#E5E7EB] bg-white text-[14px] text-[#242424] focus:outline-none focus:border-[#242424]"
                >
                  <option value="Nam">Nam</option>
                  <option value="Nữ">Nữ</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="cp-ngaysinh" className="text-[13px] font-medium text-[#242424]">
                  Ngày sinh <span className="text-[#E40014]">*</span>
                </label>
                <input
                  id="cp-ngaysinh"
                  type="date"
                  required
                  value={ngaySinh}
                  onChange={(e) => setNgaySinh(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg border border-[#E5E7EB] bg-white text-[14px] text-[#242424] tabular-nums focus:outline-none focus:border-[#242424]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full h-11 rounded-lg bg-[#242424] text-white text-[14px] font-medium hover:opacity-90 transition-opacity disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {submitting ? 'Đang lưu hồ sơ...' : 'Hoàn tất & tiếp tục'}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}

