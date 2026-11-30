import { headers } from 'next/headers';

// Endereço do site usado nos links enviados por e-mail (recuperar senha, confirmar e-mail).
// Vem da configuração; se faltar, só aceita o endereço do próprio site. Um "Host" forjado nunca vira link de e-mail.
const CANONICO = 'https://www.avancaenem.com.br';
const PERMITIDO = /^((www\.)?avancaenem\.com\.br|localhost(:\d+)?|[a-z0-9-]+\.vercel\.app)$/i;

export async function origemSite(): Promise<string> {
  const fixo = (process.env.NEXT_PUBLIC_SITE_URL ?? '').trim().replace(/\/+$/, '');
  if (/^https?:\/\/[^\s/]+$/i.test(fixo)) return fixo;
  const h = await headers();
  const host = (h.get('x-forwarded-host') ?? h.get('host') ?? '').split(',')[0].trim();
  if (!PERMITIDO.test(host)) return CANONICO;
  return `${host.startsWith('localhost') ? 'http' : 'https'}://${host}`;
}
