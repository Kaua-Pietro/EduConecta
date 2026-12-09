// Gráficos de desempenho em barras de CSS: cada barra tem rótulo em texto (nunca só cor) e o gráfico de evolução vem com tabela.
export type Linha = { id?: string | null; nome: string; respondidas: number; acertos: number };
export type Ponto = { titulo: string; data: string; nota: number | null; acertos: number | null; total: number | null };
export type Analise = { respondidas: number; acertos: number; ainda_erradas: number; reincidentes: number; por_disciplina: Linha[]; por_competencia: Linha[]; evolucao: Ponto[] };

export const pct = (a: number, t: number) => (t > 0 ? Math.round((a / t) * 100) : 0);
// Poucas respostas não dizem muito: abaixo de 3 a leitura é "pouco dado".
export function nivel(l: Linha): { txt: string; cls: string } {
  if (l.respondidas < 3) return { txt: 'Poucos dados', cls: 'nv-n' };
  const p = pct(l.acertos, l.respondidas);
  if (p < 50) return { txt: 'Atenção', cls: 'nv-a' };
  if (p < 75) return { txt: 'Evoluindo', cls: 'nv-e' };
  return { txt: 'Forte', cls: 'nv-f' };
}

export function Barras({ linhas }: { linhas: Linha[] }) {
  return (
    <ul className="ds-lista">
      {linhas.map(l => {
        const p = pct(l.acertos, l.respondidas), n = nivel(l);
        return (
          <li key={l.id ?? l.nome}>
            <div className="ds-topo"><span className="ds-nome">{l.nome}</span><span className={`ds-tag ${n.cls}`}>{n.txt}</span></div>
            <div className="ds-barra" role="img" aria-label={`${l.nome}: ${p}% de acerto, ${l.acertos} de ${l.respondidas}`}><i className={n.cls} style={{ width: `${Math.max(p, 2)}%` }} /></div>
            <small>{p}% · {l.acertos} de {l.respondidas} questões</small>
          </li>
        );
      })}
    </ul>
  );
}

export function Evolucao({ pontos }: { pontos: Ponto[] }) {
  const v = pontos.filter(p => p.acertos != null && p.total);
  if (v.length === 0) return <div className="empty">Faça um simulado para ver sua evolução.</div>;
  return (
    <>
      <div className="ds-evo" aria-hidden="true">
        {v.map((p, i) => { const x = pct(p.acertos!, p.total!); return <div key={i} className="ds-col"><span>{x}%</span><i style={{ height: `${Math.max(x, 3)}%` }} /></div>; })}
      </div>
      <details className="ds-tab"><summary>Ver em tabela</summary>
        <table><thead><tr><th>Simulado</th><th>Data</th><th>Acertos</th></tr></thead><tbody>
          {v.map((p, i) => <tr key={i}><td>{p.titulo}</td><td>{new Date(p.data).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</td><td>{p.acertos}/{p.total} ({pct(p.acertos!, p.total!)}%)</td></tr>)}
        </tbody></table>
      </details>
    </>
  );
}

export function Painel({ a }: { a: Analise }) {
  const fortes = a.por_competencia.filter(c => c.id && c.respondidas >= 3); // 'Sem competência' não é uma competência para focar
  const foco = fortes.filter(c => pct(c.acertos, c.respondidas) < 75).slice(0, 3); // já vem do mais fraco; só o que realmente precisa de atenção
  return (
    <>
      {foco.length > 0 && (
        <div className="card"><h2 className="h2">Onde focar agora</h2>
          <p className="sub">As competências com menor acerto, abaixo de 75% (com pelo menos 3 questões respondidas).</p>
          <ol className="ds-foco">{foco.map(c => <li key={c.id}><b>{c.nome}</b><span>{pct(c.acertos, c.respondidas)}% de acerto</span></li>)}</ol>
        </div>
      )}
      <div className="card"><h2 className="h2">Evolução nos simulados</h2><Evolucao pontos={a.evolucao} /></div>
      <div className="ds-2">
        <div className="card"><h2 className="h2">Por disciplina</h2><Barras linhas={a.por_disciplina} /></div>
        <div className="card"><h2 className="h2">Por competência</h2><Barras linhas={a.por_competencia} /></div>
      </div>
    </>
  );
}
