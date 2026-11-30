// Dados usados nas páginas de termos e privacidade. Para mostrar um e-mail de contato, defina
// NEXT_PUBLIC_CONTATO_EMAIL na Vercel (Settings > Environment Variables) e faça um novo deploy.
export const ESCOLA = 'ECI João Rogério Dias de Toledo';
export const CONTATO_EMAIL = (process.env.NEXT_PUBLIC_CONTATO_EMAIL ?? '').trim();
export const VERSAO_TERMOS = '2026-11-25';
export const ATUALIZADO_EM = '25 de novembro de 2026';
