import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import type { PoolClient } from 'pg';
import { withTransaction } from '../config/database.js';
import { env } from '../config/env.js';
import { AppError } from './appError.js';

const QR_PREFIX = 'FLQR1';
const MEMBER_ID_PATTERN = /^[A-Za-z0-9_-]{3,20}$/;

export interface MemberQrPassPayload {
  v: 1;
  jti: string;
  maHoiVien: string;
  iat: number;
  exp: number;
}

function getQrSigningSecret(): string {
  return env.QR_SIGNING_SECRET ?? `${env.JWT_SECRET}:qr-pass`;
}

function signSegment(payloadSegment: string): string {
  return createHmac('sha256', getQrSigningSecret())
    .update(payloadSegment)
    .digest('base64url');
}

export function signMemberQrPass(
  maHoiVien: string,
  ttlSeconds = 300,
  jti: string = randomUUID(),
): {
  jti: string;
  maHoiVien: string;
  qrToken: string;
  issuedAt: string;
  expiresAt: string;
  ttlSeconds: number;
} {
  if (!MEMBER_ID_PATTERN.test(maHoiVien)) {
    throw new AppError(400, 'INVALID_MEMBER_ID', 'Mã hội viên không hợp lệ để tạo mã QR');
  }
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = nowSec + ttlSeconds;
  const payload: MemberQrPassPayload = {
    v: 1,
    jti,
    maHoiVien,
    iat: nowSec,
    exp: expSec,
  };
  const payloadSegment = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = signSegment(payloadSegment);
  return {
    jti,
    maHoiVien,
    qrToken: `${QR_PREFIX}.${payloadSegment}.${signature}`,
    issuedAt: new Date(nowSec * 1000).toISOString(),
    expiresAt: new Date(expSec * 1000).toISOString(),
    ttlSeconds,
  };
}

export function verifyMemberQrPass(token: string): MemberQrPassPayload {
  const parts = token.trim().split('.');
  if (parts.length !== 3 || parts[0] !== QR_PREFIX || !parts[1] || !parts[2]) {
    throw new AppError(401, 'INVALID_QR_TOKEN', 'Mã QR check-in không đúng định dạng bảo mật');
  }
  const [, payloadSegment, providedSig] = parts;
  const expectedSig = signSegment(payloadSegment);
  const a = Buffer.from(expectedSig, 'utf8');
  const b = Buffer.from(providedSig, 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    throw new AppError(401, 'INVALID_QR_TOKEN', 'Chữ ký mã QR check-in không hợp lệ');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(payloadSegment, 'base64url').toString('utf8'));
  } catch {
    throw new AppError(401, 'INVALID_QR_TOKEN', 'Nội dung mã QR check-in không hợp lệ');
  }

  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    (parsed as MemberQrPassPayload).v !== 1 ||
    typeof (parsed as MemberQrPassPayload).jti !== 'string' ||
    (parsed as MemberQrPassPayload).jti.length < 8 ||
    typeof (parsed as MemberQrPassPayload).maHoiVien !== 'string' ||
    !MEMBER_ID_PATTERN.test((parsed as MemberQrPassPayload).maHoiVien) ||
    typeof (parsed as MemberQrPassPayload).exp !== 'number'
  ) {
    throw new AppError(401, 'INVALID_QR_TOKEN', 'Dữ liệu mã QR check-in không hợp lệ');
  }

  const payload = parsed as MemberQrPassPayload;
  if (payload.exp < Math.floor(Date.now() / 1000)) {
    throw new AppError(401, 'EXPIRED_QR_TOKEN', 'Mã QR check-in đã hết hạn. Vui lòng làm mới mã QR.');
  }

  return payload;
}

export async function issueMemberQrPass(maHoiVien: string, ttlSeconds = 300) {
  const jti = randomUUID();
  const signed = signMemberQrPass(maHoiVien, ttlSeconds, jti);
  await withTransaction(async (client) => {
    await client.query(
      `DELETE FROM public.QR_PASS_TOKEN
        WHERE ExpiresAt <= LOCALTIMESTAMP - INTERVAL '1 hour'`,
    );
    await client.query(
      `UPDATE public.QR_PASS_TOKEN
          SET RevokedAt = LOCALTIMESTAMP
        WHERE MaHoiVien = $1
          AND UsedAt IS NULL
          AND RevokedAt IS NULL`,
      [maHoiVien],
    );
    await client.query(
      `INSERT INTO public.QR_PASS_TOKEN (Jti, MaHoiVien, IssuedAt, ExpiresAt)
       VALUES ($1, $2, LOCALTIMESTAMP, LOCALTIMESTAMP + ($3 * INTERVAL '1 second'))`,
      [jti, maHoiVien, ttlSeconds],
    );
  });
  return signed;
}

export async function consumeMemberQrPass(
  client: PoolClient,
  token: string,
  deviceId: string,
  action: 'CHECKIN' | 'CHECKOUT',
): Promise<MemberQrPassPayload> {
  const payload = verifyMemberQrPass(token);
  const updated = await client.query<{ jti: string }>(
    `UPDATE public.QR_PASS_TOKEN
        SET UsedAt = LOCALTIMESTAMP,
            UsedByDevice = $2,
            UsedAction = $3
      WHERE Jti = $1
        AND MaHoiVien = $4
        AND UsedAt IS NULL
        AND RevokedAt IS NULL
        AND ExpiresAt > LOCALTIMESTAMP
      RETURNING Jti AS jti`,
    [payload.jti, deviceId.slice(0, 50), action, payload.maHoiVien],
  );

  if (updated.rowCount === 1) {
    return payload;
  }

  const stateRes = await client.query<{
    usedat: Date | null;
    revokedat: Date | null;
    is_expired: boolean;
  }>(
    `SELECT UsedAt AS usedat,
            RevokedAt AS revokedat,
            (ExpiresAt <= LOCALTIMESTAMP) AS is_expired
       FROM public.QR_PASS_TOKEN
      WHERE Jti = $1
        AND MaHoiVien = $2`,
    [payload.jti, payload.maHoiVien],
  );
  const row = stateRes.rows[0];
  if (!row) {
    throw new AppError(401, 'INVALID_QR_TOKEN', 'Mã QR check-in không tồn tại trên hệ thống');
  }
  if (row.usedat) {
    throw new AppError(401, 'QR_ALREADY_USED', 'Mã QR này đã được sử dụng. Vui lòng tạo mã QR mới.');
  }
  if (row.revokedat) {
    throw new AppError(401, 'QR_REVOKED', 'Mã QR này đã bị thay thế bởi mã QR mới hơn.');
  }
  if (row.is_expired) {
    throw new AppError(401, 'EXPIRED_QR_TOKEN', 'Mã QR check-in đã hết hạn. Vui lòng làm mới mã QR.');
  }
  throw new AppError(401, 'INVALID_QR_TOKEN', 'Không thể xác thực mã QR check-in');
}
