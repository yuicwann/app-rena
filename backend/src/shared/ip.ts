import { Context } from 'hono';

const SAFE_IP_RE = /^[0-9a-fA-F:.]{3,45}$/;

/**
 * Ekstrak IP klien dengan aman.
 * Hanya membaca proxy header jika `trustedProxyHops > 0`, dan mengambil hop ke-`trustedProxyHops`
 * dari sisi kanan `x-forwarded-for` agar header palsu di sisi kiri tidak bisa mem-bypass rate limit.
 */
export function getClientIp(c: Context, trustedProxyHops = 1): string {
  if (trustedProxyHops > 0) {
    const forwarded = c.req.header('x-forwarded-for');
    if (forwarded) {
      const parts = forwarded
        .split(',')
        .map((p) => p.trim())
        .filter((p) => SAFE_IP_RE.test(p));
      if (parts.length > 0) {
        const clientIndex = Math.max(0, parts.length - trustedProxyHops);
        const selected = parts[clientIndex];
        if (selected) return selected;
      }
    }

    const cfConnectingIp = c.req.header('cf-connecting-ip')?.trim();
    if (cfConnectingIp && SAFE_IP_RE.test(cfConnectingIp)) return cfConnectingIp;

    const realIp = c.req.header('x-real-ip')?.trim();
    if (realIp && SAFE_IP_RE.test(realIp)) return realIp;
  }

  return '127.0.0.1';
}
