import jsQR from 'jsqr';

export function parseMemberQrPayload(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let candidate = trimmed;
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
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

