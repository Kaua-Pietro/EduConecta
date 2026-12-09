'use client';
import { useState, useTransition } from 'react';
import { errosParaCartoes } from '@/lib/acoes/aluno';

export function BotaoErros({ qtd }: { qtd: number }) {
  const [msg, setMsg] = useState<string | null>(null);
  const [pend, ini] = useTransition();
  if (qtd === 0) return null;
  return (
    <div className="ds-acao">
      <button className="btn pri" disabled={pend} onClick={() => ini(async () => {
        const r = await errosParaCartoes();
        setMsg(!r.ok ? (r.erro ?? 'Não foi possível agora.') : r.criados ? `${r.criados} cartões criados. Vá em Flashcards para revisar.` : 'Esses erros já estão nos seus flashcards.');
      })}>{pend ? 'Criando…' : 'Transformar meus erros em flashcards'}</button>
      {msg && <p className="sub" role="status">{msg}</p>}
    </div>
  );
}
