const sup = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
// CAPTCHA (Cloudflare Turnstile): só libera o domínio dele se a chave estiver configurada.
const ts = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ? ' https://challenges.cloudflare.com' : '';
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'" + ts + (process.env.NODE_ENV === 'production' ? '' : " 'unsafe-eval'"),
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  `img-src 'self' data: blob: ${sup}`,
  `connect-src 'self' ${sup} ${sup.replace('https://', 'wss://')}${ts}`,
  "frame-src https://www.youtube.com https://www.youtube-nocookie.com " + sup + ts,
  "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'", "object-src 'none'",
].join('; ');

/** @type {import('next').NextConfig} */
export default {
  reactStrictMode: true,
  poweredByHeader: false,
  // Apostilas em PDF (até 10 MB) são enviadas por Server Action; o limite do corpo fica um pouco acima disso.
  // staleTimes: telas já visitadas reabrem na hora durante 20 s (ações do usuário invalidam o cache).
  experimental: { serverActions: { bodySizeLimit: '12mb' }, staleTimes: { dynamic: 20, static: 180 } },
  async headers() {
    return [{ source: '/(.*)', headers: [
      { key: 'Content-Security-Policy', value: csp },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
      { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
      { key: 'X-Permitted-Cross-Domain-Policies', value: 'none' },
    ] }];
  },
};
