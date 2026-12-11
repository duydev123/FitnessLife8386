import jsQR from 'jsqr';

const SIGNED_QR_PATTERN = /^FLQR1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

export function isSignedQrToken(raw: string): boolean {
  return SIGNED_QR_PATTERN.test(raw.trim());
}

export function parseMemberQrPayload(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (isSignedQrToken(trimmed)) {
    return trimmed;
  }

  let candidate = trimmed;
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      const qrToken = parsed.qrToken;
      if (typeof qrToken === 'string' && isSignedQrToken(qrToken)) {
        return qrToken.trim();
      }
      const val = parsed.maHoiVien ?? parsed.memberId;
      if (typeof val !== 'string') return null;
      candidate = val.trim();
    } catch {
      return null;
    }
  } else if (trimmed.startsWith('fitnesslife://member/')) {
    candidate = trimmed.slice('fitnesslife://member/'.length).trim();
  }

  return /^[A-Za-z0-9_-]{3,20}$/.test(candidate) ? candidate : null;
}

export function decodeQrFromImageData(imageData: {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}): string | null {
  const result = jsQR(imageData.data, imageData.width, imageData.height, {
    inversionAttempts: 'dontInvert',
  });
  return result?.data ? parseMemberQrPayload(result.data) : null;
}

