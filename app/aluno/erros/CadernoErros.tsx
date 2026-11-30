'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Icon } from '@/components/Icon';

export type ErroQ = { id: string; enunciado: string; alternativas: string[]; correta: number; minha: number | null; comentario: string | null; imagem: string | null; comentarioImagem: string | null; competencia: string; origem: string };
const L = 'ABCDEF';

// Cada questão pode ser refeita aqui mesmo: escolha uma alternativa e veja na hora se acertou.
// "Já domino" esconde a questão neste aparelho.
export function CadernoErros({ alunoId, itens, total }: { alunoId: string; itens: ErroQ[]; total: number }) {
  const chave = `erros:${alunoId}`;
  const [dominadas, setDominadas] = useState<string[]>([]);
  const [filtro, setFiltro] = useState('');
  const [tentativa, setTentativa] = useState<Record<string, number>>({});
  useEffect(() => { try { setDominadas(JSON.parse(localStorage.getItem(chave) || '[]')); } catch { /* sem armazenamento */ } }, [chave]);
  function dominar(id: string) { const n = [...dominadas, id]; setDominadas(n); try { localStorage.setItem(chave, JSON.stringify(n)); } catch { /* ok */ } }
  function restaurar() { setDominadas([]); try { localStorage.removeItem(chave); } catch { /* ok */ } }

  const comps = useMemo(() => [...new Set(itens.map(i => i.competencia))].sort(), [itens]);
  const lista = itens.filter(i => !dominadas.includes(i.id) && (!filtro || i.competencia === filtro));
  const escondidas = itens.filter(i => dominadas.includes(i.id)).length;

  if (!itens.length) return <div className="card"><div className="empty">Nenhuma questão para revisar. Você acertou tudo nos simulados mais recentes. 🎉</div></div>;
  return (
    <div className="stack">
      <div className="card">
        <div className="row sb" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div className="field" style={{ minWidth: 220 }}><label htmlFor="comp">Competência</label>
            <select id="comp" className="inp" value={filtro} onChange={e => setFiltro(e.target.value)}>
              <option value="">Todas ({itens.length - escondidas})</option>{comps.map(c => <option key={c} value={c}>{c}</option>)}
            </select></div>
          {escondidas > 0 && <button type="button" className="btn sm" onClick={restaurar}>Mostrar as {escondidas} que marquei como dominadas</button>}
        </div>
        {total > itens.length && <p className="sub" style={{ marginTop: 10, fontSize: 13 }}>Mostrando as {itens.length} mais recentes de {total}.</p>}
      </div>
      {lista.length === 0 && <div className="card"><div className="empty">Nada para mostrar com esse filtro.</div></div>}
      {lista.map(q => {
        const esc = tentativa[q.id]; const feito = esc !== undefined; const acertou = feito && esc === q.correta;
        return (
          <div key={q.id} className="card">
            <div className="row sb" style={{ flexWrap: 'wrap', gap: 8 }}><span className="pill">{q.competencia}</span><span className="sub" style={{ fontSize: 13 }}>{q.origem}</span></div>
            <p style={{ margin: '10px 0 12px', textWrap: 'pretty', whiteSpace: 'pre-wrap' }}>{q.enunciado}</p>
            {q.imagem && <img className="qimg" src={q.imagem} alt="Imagem da questão" />}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {q.alternativas.map((o, k) => {
                const cls = feito ? (k === q.correta ? ' right' : k === esc ? ' wrong' : '') : '';
                return <button key={k} type="button" className={`alt${cls}`} disabled={feito} aria-pressed={esc === k}
                  onClick={() => setTentativa(t => ({ ...t, [q.id]: k }))}><span className="lt">{L[k]}</span><span>{o}{feito && k === q.correta && <b> (correta)</b>}{feito && k === esc && k !== q.correta && <b> (sua resposta agora)</b>}</span></button>;
              })}
            </div>
            {!feito && <p className="sub" style={{ marginTop: 10, fontSize: 13 }}>{q.minha === null ? 'Você deixou esta em branco.' : `Antes você marcou ${L[q.minha]}.`} Tente de novo.</p>}
            {feito && (
              <div className="note" style={{ marginTop: 12 }} role="status">
                <p><b>{acertou ? 'Acertou! ' : 'Ainda não. '}</b>{acertou ? 'Se já domina o assunto, pode tirar a questão do caderno.' : `A correta é a alternativa ${L[q.correta]}.`}</p>
                {q.comentario && <p style={{ marginTop: 6 }}><b>Por quê:</b> {q.comentario}</p>}
                {q.comentarioImagem && <img className="qimg" src={q.comentarioImagem} alt="Imagem do comentário" />}
              </div>
            )}
            <div className="row" style={{ marginTop: 12, gap: 8, flexWrap: 'wrap' }}>
              {feito && <button type="button" className="btn sm" onClick={() => setTentativa(t => { const n = { ...t }; delete n[q.id]; return n; })}>Tentar de novo</button>}
              <button type="button" className="btn sm" onClick={() => dominar(q.id)}>Já domino</button>
              <Link className="btn sm" href={`/aluno/duvidas?ctx=${encodeURIComponent(`Caderno de erros · ${q.origem}`)}`}><Icon n="chat" s={14} /> Perguntar ao professor</Link>
            </div>
          </div>
        );
      })}
    </div>
  );
}
