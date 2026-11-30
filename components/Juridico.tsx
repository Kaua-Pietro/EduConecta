import Link from 'next/link';
import type { ReactNode } from 'react';
import { Logo } from '@/components/Logo';
import { ATUALIZADO_EM } from '@/lib/instituicao';

// Moldura simples e legível para as páginas públicas de termos e privacidade.
export function Juridico({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <main className="juridico">
      <div className="row" style={{ gap: 10 }}><Logo /><div><b style={{ fontWeight: 600 }}>Avança ENEM</b><div className="sub" style={{ fontSize: 13 }}>Plataforma de estudos</div></div></div>
      <h1 className="h1" style={{ marginTop: 20 }}>{titulo}</h1>
      <p className="sub">Última atualização: {ATUALIZADO_EM}</p>
      <div className="jtexto">{children}</div>
      <nav className="row" style={{ gap: 12, marginTop: 28, flexWrap: 'wrap' }} aria-label="Outras páginas">
        <Link className="btn sm" href="/">Voltar ao início</Link>
        <Link className="btn sm ghost" href="/termos">Termos de uso</Link>
        <Link className="btn sm ghost" href="/privacidade">Política de privacidade</Link>
      </nav>
    </main>
  );
}
