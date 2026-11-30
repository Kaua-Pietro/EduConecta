'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { apagarCartao, criarCartao, revisarCartao } from '@/lib/acoes/aluno';

export type Cartao = { id: string; materia: string | null; frente: string; verso: string; caixa: number; proxima: string };

export function Flashcards({ cartoes, hoje }: { cartoes: Cartao[]; hoje: string }) {
  const router = useRouter();
  const [pend, iniciar] = useTransition();
  const [fila, setFila] = useState<Cartao[] | null>(null);   // sessão de estudo em andamento
  const [i, setI] = useState(0);
  const [virado, setVirado] = useState(false);
  const [acertos, setAcertos] = useState(0);
  const [erro, setErro] = useState('');
  const [frente, setFrente] = useState(''); const [verso, setVerso] = useState(''); const [materia, setMateria] = useState('');
  const devidos = cartoes.filter(c => c.proxima <= hoje);

  function comecar(todos: boolean) {
    const base = todos ? cartoes : devidos;
    setFila([...base].sort(() => Math.random() - 0.5)); setI(0); setVirado(false); setAcertos(0);
  }
  function responder(ok: boolean) {
    if (!fila) return; const c = fila[i];
    iniciar(async () => { await revisarCartao(c.id, ok); });
    if (ok) setAcertos(a => a + 1);
    setVirado(false); setI(n => n + 1);
  }
  function salvar(e: React.FormEvent) {
    e.preventDefault(); setErro('');
    iniciar(async () => {
      const r = await criarCartao(frente, verso, materia);
      if (!r.ok) { setErro(r.erro ?? 'Não foi possível salvar.'); return; }
      setFrente(''); setVerso(''); router.refresh();
    });
  }

  if (fila) {
    const fim = i >= fila.length; const c = fila[i];
    return (
      <div className="card" style={{ maxWidth: 640 }}>
        {fim ? (
          <div className="stack">
            <h2 className="h2">Sessão concluída</h2>
            <p>Você acertou {acertos} de {fila.length}. Os que errou voltam hoje; os que acertou voltam mais para frente.</p>
            <div className="row"><button className="btn pri" onClick={() => { setFila(null); router.refresh(); }}>Voltar</button></div>
          </div>
        ) : (
          <div className="stack">
            <div className="row sb"><small>{i + 1} de {fila.length}{c.materia ? ` · ${c.materia}` : ''}</small><button className="btn sm" onClick={() => { setFila(null); router.refresh(); }}>Sair</button></div>
            <div style={{ minHeight: 140, padding: 16, border: '1px solid var(--line)', borderRadius: 12, whiteSpace: 'pre-wrap', fontSize: 18 }} aria-live="polite">
              {virado ? c.verso : c.frente}
            </div>
            {!virado
              ? <button className="btn pri" onClick={() => setVirado(true)}>Mostrar resposta</button>
              : <div className="row" style={{ gap: 8 }}>
                  <button className="btn" disabled={pend} onClick={() => responder(false)}>Errei</button>
                  <button className="btn pri" disabled={pend} onClick={() => responder(true)}>Acertei</button>
                </div>}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="split">
      <div className="stack">
        <div className="card">
          <h2 className="h2">Estudar</h2>
          <p className="sub" style={{ margin: '4px 0 10px' }}>{devidos.length ? `${devidos.length} cartão(ões) para revisar hoje.` : cartoes.length ? 'Nada para revisar hoje. Volte amanhã ou estude todos.' : 'Crie seu primeiro cartão ao lado.'}</p>
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            <button className="btn pri" disabled={!devidos.length} onClick={() => comecar(false)}>Revisar hoje</button>
            <button className="btn" disabled={!cartoes.length} onClick={() => comecar(true)}>Estudar todos</button>
          </div>
        </div>
        <div className="card">
          <h2 className="h2" style={{ marginBottom: 6 }}>Meus cartões</h2>
          <div className="list">
            {cartoes.length ? cartoes.map(c => (
              <div key={c.id} className="li" style={{ alignItems: 'flex-start' }}>
                <div className="tx"><b>{c.frente}</b><small>{c.materia ? `${c.materia} · ` : ''}caixa {c.caixa + 1} de 5{c.proxima <= hoje ? ' · revisar hoje' : ''}</small></div>
                <button className="btn sm" disabled={pend} aria-label={`Apagar cartão ${c.frente.slice(0, 30)}`} onClick={() => iniciar(async () => { await apagarCartao(c.id); router.refresh(); })}>Apagar</button>
              </div>
            )) : <div className="empty">Nenhum cartão ainda.</div>}
          </div>
        </div>
      </div>
      <div className="card">
        <h2 className="h2">Novo cartão</h2>
        <form onSubmit={salvar} className="form">
          <div className="field full"><label htmlFor="fm">Matéria (opcional)</label><input id="fm" className="inp" maxLength={40} value={materia} onChange={e => setMateria(e.target.value)} placeholder="Ex.: História" /></div>
          <div className="field full"><label htmlFor="ff">Frente (pergunta)</label><textarea id="ff" className="inp" maxLength={400} required value={frente} onChange={e => setFrente(e.target.value)} /></div>
          <div className="field full"><label htmlFor="fv">Verso (resposta)</label><textarea id="fv" className="inp" maxLength={800} required value={verso} onChange={e => setVerso(e.target.value)} /></div>
          <div className="full row"><button className="btn pri" type="submit" disabled={pend}>{pend ? 'Aguarde…' : 'Salvar cartão'}</button>{erro && <span className="erro" role="alert">{erro}</span>}</div>
        </form>
      </div>
    </div>
  );
}
