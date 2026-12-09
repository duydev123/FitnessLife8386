import { useState } from 'react';
import { Button, ErrorState, FormField, Modal } from '../../../../components/ui';
import { frontDeskApi } from '../../services/frontDeskApi';
import type { MemberDetail } from '../../types';

interface RegisterMemberModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (member: MemberDetail) => void;
}

export function RegisterMemberModal({ open, onClose, onCreated }: RegisterMemberModalProps) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [gender, setGender] = useState<'Nam' | 'Nữ'>('Nam');
  const [birthDate, setBirthDate] = useState('1998-01-01');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const inputStyle = {
    padding: '8px 10px',
    borderRadius: 'var(--fl-radius-md)',
    border: '1px solid var(--fl-border)',
    backgroundColor: 'var(--fl-bg-surface)',
    fontSize: '0.875rem',
    width: '100%',
  } as const;

  const handleClose = () => {
    setError(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError('Họ và tên phải có ít nhất 2 ký tự.');
      return;
    }
    if (!/^0[0-9]{9,10}$/.test(phone.trim())) {
      setError('Số điện thoại phải gồm 10–11 chữ số và bắt đầu bằng số 0.');
      return;
    }
    if (!/^[0-9]{12}$/.test(nationalId.trim())) {
      setError('CCCD phải gồm đúng 12 chữ số.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await frontDeskApi.createMember({
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        nationalId: nationalId.trim(),
        gender,
        birthDate,
      });
      setFullName('');
      setPhone('');
      setEmail('');
      setNationalId('');
      onCreated(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể đăng ký hội viên.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} title="Đăng ký hội viên mới (Mặc định hạng Silver)" onClose={handleClose}>
      <form onSubmit={(e) => void handleSubmit(e)} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {error && <ErrorState message={error} />}

        <FormField label="Họ và tên *" htmlFor="reg-fullname">
          <input
            id="reg-fullname"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Ví dụ: Nguyễn Minh Anh"
            style={inputStyle}
            required
          />
        </FormField>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <FormField label="Số điện thoại *" htmlFor="reg-phone">
            <input
              id="reg-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0901234567"
              style={inputStyle}
              required
            />
          </FormField>

          <FormField label="Số CCCD (12 số) *" htmlFor="reg-cccd">
            <input
              id="reg-cccd"
              type="text"
              maxLength={12}
              value={nationalId}
              onChange={(e) => setNationalId(e.target.value.replace(/\D/g, ''))}
              placeholder="079098001234"
              style={inputStyle}
              required
            />
          </FormField>
        </div>

        <FormField label="Email *" htmlFor="reg-email">
          <input
            id="reg-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="member@email.com"
            style={inputStyle}
            required
          />
        </FormField>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <FormField label="Giới tính *" htmlFor="reg-gender">
            <select
              id="reg-gender"
              value={gender}
              onChange={(e) => setGender(e.target.value as 'Nam' | 'Nữ')}
              style={inputStyle}
            >
              <option value="Nam">Nam</option>
              <option value="Nữ">Nữ</option>
            </select>
          </FormField>

          <FormField label="Ngày sinh (≥ 15 tuổi) *" htmlFor="reg-birth">
            <input
              id="reg-birth"
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              style={inputStyle}
              required
            />
          </FormField>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
          <Button type="button" variant="outline" onClick={handleClose} disabled={submitting}>
            Hủy
          </Button>
          <Button type="submit" variant="primary" loading={submitting}>
            Xác nhận đăng ký
          </Button>
        </div>
      </form>
    </Modal>
  );
}
