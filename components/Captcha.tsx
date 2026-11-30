'use client';
import { useEffect, useRef, useState } from 'react';

// CAPTCHA do Cloudflare Turnstile. Só aparece se NEXT_PUBLIC_TURNSTILE_SITE_KEY estiver configurada; sem ela não faz nada.
// Coloque dentro de um <form>: o código gerado vai num campo escondido chamado "cf-turnstile-response".
const CHAVE = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? '';
type Turnstile = { render: (el: HTMLElement, o: Record<string, unknown>) => string; reset: (id?: string) => void; remove: (id?: string) => void };

export function Captcha() {
  const box = useRef<HTMLDivElement>(null);
  const [token, setToken] = useState('');
  useEffect(() => {
    if (!CHAVE || !box.current) return;
    const el = box.current; let id: string | undefined; let vivo = true; let timer: ReturnType<typeof setTimeout> | undefined;
    const ts = () => (window as unknown as { turnstile?: Turnstile }).turnstile;
    const montar = () => {
      const t = ts(); if (!vivo || !t || id) return;
      id = t.render(el, { sitekey: CHAVE, language: 'pt-br', theme: 'auto', callback: (k: string) => setToken(k), 'expired-callback': () => setToken(''), 'error-callback': () => setToken('') });
    };
    if (ts()) montar();
    else {
      let s = document.querySelector<HTMLScriptElement>('script[data-turnstile]');
      if (!s) { s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.async = true; s.dataset.turnstile = '1'; document.head.appendChild(s); }
      s.addEventListener('load', montar);
    }
    // O código vale para um único envio: depois de enviar o formulário, pede um novo.
    const form = el.closest('form');
    const aoEnviar = () => { timer = setTimeout(() => { setToken(''); const t = ts(); if (t && id) t.reset(id); }, 1500); };
    form?.addEventListener('submit', aoEnviar);
    return () => { vivo = false; if (timer) clearTimeout(timer); form?.removeEventListener('submit', aoEnviar); const t = ts(); if (t && id) t.remove(id); };
  }, []);
  if (!CHAVE) return null;
  return <div className="full"><div ref={box} /><input type="hidden" name="cf-turnstile-response" value={token} readOnly /></div>;
}
