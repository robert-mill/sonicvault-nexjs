import crypto from 'crypto';

const SECRET = process.env.DOWNLOAD_TOKEN_SECRET || 'dev-fallback-secret';

interface TokenPayload {
  trackId: string;
  orderId: string;
  exp: number;
}

export function signDownloadToken(trackId: string, orderId: string, ttlSeconds = 3600): string {
  const payload: TokenPayload = {
    trackId,
    orderId,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', SECRET).update(encoded).digest('base64url');
  return `${encoded}.${signature}`;
}

export function verifyDownloadToken(token: string, expectedTrackId: string): TokenPayload | null {
  const [encoded, signature] = token.split('.');
  if (!encoded || !signature) return null;

  const expectedSig = crypto.createHmac('sha256', SECRET).update(encoded).digest('base64url');
  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSig))) {
    return null;
  }

  const payload: TokenPayload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
  if (payload.trackId !== expectedTrackId) return null;
  if (payload.exp < Math.floor(Date.now() / 1000)) return null;

  return payload;
}