import { useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Badge,
  Button,
  Drawer,
  EmptyState,
  ErrorState,
  FormField,
  LoadingState,
} from '../../../../components/ui';
import { formatDateTimeVn, formatIsoDateVn, formatVnd } from '../../../../utils/formatters';
import { useFrontDeskMembers } from '../frontDeskMembersContextInstance';

type DrawerTab = 'profile' | 'packages' | 'history';

export function MemberDetailDrawer() {
  const navigate = useNavigate();
  const {
    selectedMemberId,
    detail,
    detailLoading,
    detailError,
    closeDetail,
    saving,
    saveError,
    clearSaveError,
    updateMember,
  } = useFrontDeskMembers();

  const [tab, setTab] = useState<DrawerTab>('profile');
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState<'Nam' | 'Nữ'>('Nam');
  const [birthDate, setBirthDate] = useState('');

  const startEdit = () => {
    if (!detail) return;
    clearSaveError();
    setFullName(detail.fullName);
    setPhone(detail.phone);
    setEmail(detail.email);
    setGender(detail.gender);
    setBirthDate(detail.birthDate);
    setEditing(true);
  };

  const handleClose = () => {
    setEditing(false);
    setTab('profile');
    closeDetail();
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    const ok = await updateMember(detail.memberId, {
      fullName: fullName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      gender,
      birthDate,
    });
    if (ok) setEditing(false);
  };

  const inputStyle = {
    padding: '7px 10px',
    borderRadius: 'var(--fl-radius-md)',
    border: '1px solid var(--fl-border)',
    fontSize: '0.875rem',
    width: '100%',
  } as const;

  return (
    <Drawer
      open={Boolean(selectedMemberId)}
      title={detail ? `Hồ sơ hội viên: ${detail.fullName}` : 'Hồ sơ hội viên'}
      onClose={handleClose}
    >
      {detailLoading ? (
        <LoadingState message="Đang tải hồ sơ hội viên..." />
      ) : detailError ? (
        <ErrorState message={detailError} />
      ) : detail ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', fontSize: '0.875rem' }}>
          {saveError && <ErrorState message={saveError} />}

          {/* Member Summary Card */}
          <div
            style={{
              padding: '14px',
              borderRadius: 'var(--fl-radius-md)',
              backgroundColor: 'var(--fl-bg-subtle)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <div>
              <div style={{ fontWeight: 700, fontSize: '1rem' }}>{detail.fullName}</div>
              <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)', marginTop: '2px' }}>
                {detail.memberId} · Chiết khấu {Math.round(detail.discountRate * 100)}%
              </div>
              <div className="tabular-nums" style={{ fontSize: '0.75rem', color: 'var(--fl-text-secondary)', marginTop: '4px' }}>
                Chi tiêu năm: <strong>{formatVnd(detail.annualSpending)}</strong> · Điểm: <strong>{detail.loyaltyPoints}</strong>
              </div>
            </div>
            <span
              style={{
                padding: '4px 12px',
                borderRadius: 'var(--fl-radius-full)',
                fontSize: '0.75rem',
                fontWeight: 600,
                backgroundColor: detail.tierName === 'Platinum' ? '#18181b' : '#ffffff',
                color: detail.tierName === 'Platinum' ? '#ffffff' : '#18181b',
                border: '1px solid var(--fl-border-strong)',
              }}
            >
              {detail.tierName}
            </span>
          </div>

          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              handleClose();
              navigate(`/front-desk/pos?memberId=${encodeURIComponent(detail.memberId)}`);
            }}
          >
            <ShoppingBag size={14} />
            Lập hóa đơn POS cho hội viên này
          </Button>

          {/* Tabs */}
          <div style={{ display: 'flex', gap: '14px', borderBottom: '1px solid var(--fl-border)' }}>
            {(
              [
                { id: 'profile', label: 'Thông tin' },
                { id: 'packages', label: `Gói tập (${detail.subscriptions.length})` },
                { id: 'history', label: 'Hóa đơn & Check-in' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                style={{
                  background: 'none',
                  border: 'none',
                  borderBottom: tab === t.id ? '2px solid #18181b' : '2px solid transparent',
                  padding: '8px 2px',
                  fontSize: '0.8125rem',
                  fontWeight: tab === t.id ? 600 : 500,
                  color: tab === t.id ? 'var(--fl-text-primary)' : 'var(--fl-text-muted)',
                  cursor: 'pointer',
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'profile' &&
            (!editing ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Số điện thoại</div>
                    <div className="tabular-nums" style={{ fontWeight: 600 }}>{detail.phone}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>CCCD</div>
                    <div className="mono" style={{ fontWeight: 500 }}>{detail.nationalId}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Email</div>
                    <div>{detail.email}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Giới tính / Ngày sinh</div>
                    <div className="tabular-nums">
                      {detail.gender} · {formatIsoDateVn(detail.birthDate)}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Ngày đăng ký</div>
                    <div className="tabular-nums">{formatIsoDateVn(detail.registeredDate)}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Buổi PT còn lại</div>
                    <div className="tabular-nums" style={{ fontWeight: 600 }}>{detail.ptSessionsRemaining} buổi</div>
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={startEdit} style={{ alignSelf: 'flex-start' }}>
                  Chỉnh sửa thông tin
                </Button>
              </div>
            ) : (
              <form onSubmit={(e) => void handleSave(e)} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <FormField label="Họ và tên" htmlFor="edit-hv-name">
                  <input id="edit-hv-name" value={fullName} onChange={(e) => setFullName(e.target.value)} style={inputStyle} required />
                </FormField>
                <FormField label="Số điện thoại" htmlFor="edit-hv-phone">
                  <input id="edit-hv-phone" value={phone} onChange={(e) => setPhone(e.target.value)} style={inputStyle} required />
                </FormField>
                <FormField label="Email" htmlFor="edit-hv-email">
                  <input id="edit-hv-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} style={inputStyle} required />
                </FormField>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <FormField label="Giới tính" htmlFor="edit-hv-gender">
                    <select id="edit-hv-gender" value={gender} onChange={(e) => setGender(e.target.value as 'Nam' | 'Nữ')} style={inputStyle}>
                      <option value="Nam">Nam</option>
                      <option value="Nữ">Nữ</option>
                    </select>
                  </FormField>
                  <FormField label="Ngày sinh" htmlFor="edit-hv-birth">
                    <input id="edit-hv-birth" type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} style={inputStyle} required />
                  </FormField>
                </div>
                <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                  <Button type="submit" variant="primary" size="sm" loading={saving}>
                    Lưu thay đổi
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => setEditing(false)}>
                    Hủy
                  </Button>
                </div>
              </form>
            ))}

          {tab === 'packages' &&
            (detail.subscriptions.length === 0 ? (
              <EmptyState title="Chưa đăng ký gói tập nào" />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {detail.subscriptions.map((sub) => (
                  <div
                    key={sub.subscriptionId}
                    style={{
                      padding: '10px 12px',
                      border: '1px solid var(--fl-border)',
                      borderRadius: 'var(--fl-radius-md)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 600 }}>{sub.packageName}</span>
                      <Badge tone={sub.status === 'Đang hiệu lực' ? 'success' : 'neutral'}>
                        {sub.status}
                      </Badge>
                    </div>
                    <div className="tabular-nums" style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)', marginTop: '4px' }}>
                      {formatIsoDateVn(sub.startDate)} → {formatIsoDateVn(sub.endDate)}
                      {sub.category === 'PT 1-1' ? ` · Còn ${sub.ptSessionsRemaining} buổi PT` : ''}
                    </div>
                  </div>
                ))}
              </div>
            ))}

          {tab === 'history' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <div style={{ fontWeight: 600, marginBottom: '6px' }}>Hóa đơn gần đây</div>
                {detail.recentInvoices.length === 0 ? (
                  <div style={{ fontSize: '0.8125rem', color: 'var(--fl-text-muted)' }}>Chưa có hóa đơn.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {detail.recentInvoices.map((inv) => (
                      <div
                        key={inv.invoiceId}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          padding: '8px 10px',
                          border: '1px solid var(--fl-border)',
                          borderRadius: 'var(--fl-radius-sm)',
                          fontSize: '0.8125rem',
                        }}
                      >
                        <div>
                          <div className="mono" style={{ fontWeight: 600 }}>{inv.invoiceId}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>
                            {formatDateTimeVn(inv.createdAt)} · {inv.paymentMethod}
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div className="tabular-nums" style={{ fontWeight: 600 }}>{formatVnd(inv.finalAmount)}</div>
                          <Badge tone={inv.status === 'Đã thanh toán' ? 'success' : 'neutral'}>{inv.status}</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div style={{ fontWeight: 600, marginBottom: '6px' }}>Check-in gần đây</div>
                {detail.recentCheckins.length === 0 ? (
                  <div style={{ fontSize: '0.8125rem', color: 'var(--fl-text-muted)' }}>Chưa có lượt check-in.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {detail.recentCheckins.map((ci) => (
                      <div
                        key={ci.checkInId}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          padding: '8px 10px',
                          border: '1px solid var(--fl-border)',
                          borderRadius: 'var(--fl-radius-sm)',
                          fontSize: '0.8125rem',
                        }}
                      >
                        <span>{ci.branchName}</span>
                        <span className="tabular-nums" style={{ color: 'var(--fl-text-muted)' }}>
                          {formatDateTimeVn(ci.checkInTime)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      ) : null}
    </Drawer>
  );
}
