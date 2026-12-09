'use client';
import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { salvarPlano } from '@/lib/acoes/aluno';
import { diasAte, montarSemana, type Disc } from '@/lib/plano';

const NOMES = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const LONGOS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const fmt = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}` : `${m} min`);

export function Plano({ ativo, hoje, discs, feitos, inicial }: {
  ativo: boolean; hoje: string; discs: Disc[]; feitos: Record<string, number>;
  inicial: { dataProva: string; horas: number; dias: number[] } | null;
}) {
  const router = useRouter(); const [pend, iniciar] = useTransition();
  const [horas, setHoras] = useState(inicial?.horas ?? 8);
  const [dias, setDias] = useState<number[]>(inicial?.dias ?? [1, 2, 3, 4, 5]);
  const [prova, setProva] = useState(inicial && inicial.dataProva >= hoje ? inicial.dataProva : '');   // prova que já passou não fica no campo
  const [erro, setErro] = useState(''); const [ok, setOk] = useState(false);
  const semana = useMemo(() => montarSemana({ horasSemana: horas, dias, discs, hoje }), [horas, dias, discs, hoje]);
  const planejado = semana.reduce((s, d) => s + d.minutos, 0);
  const feito = semana.reduce((s, d) => s + (d.minutos ? Math.min(feitos[d.data] ?? 0, d.minutos) : 0), 0);
  const faltam = prova ? diasAte(prova, hoje) : null;
  const alternar = (d: number) => { setOk(false); setDias(x => (x.includes(d) ? x.filter(y => y !== d) : [...x, d].sort())); };

  function salvar(e: React.FormEvent) {
    e.preventDefault(); setErro(''); setOk(false);
    iniciar(async () => {
      const r = await salvarPlano(prova, horas, dias);
      if (!r.ok) { setErro(r.erro ?? 'Não foi possível salvar.'); return; }
      setOk(true); router.refresh();
    });
  }

  return (
    <div className="pl-wrap">
      <form className="card pl-form" onSubmit={salvar}>
        <h2 className="h2">Seu ritmo</h2>
        <div className="field">
          <label htmlFor="pl-h">Horas de estudo por semana: <b>{horas}h</b></label>
          <input id="pl-h" type="range" min={1} max={30} value={horas} onChange={e => { setHoras(+e.target.value); setOk(false); }} />
        </div>
        <div className="field">
          <label id="pl-d">Dias em que você estuda</label>
          <div className="chips" role="group" aria-labelledby="pl-d">
            {NOMES.map((n, d) => <button type="button" key={d} className={'chip' + (dias.includes(d) ? ' on' : '')} aria-pressed={dias.includes(d)} onClick={() => alternar(d)}>{n}</button>)}
          </div>
        </div>
        <div className="field">
          <label htmlFor="pl-p">Data da sua prova (opcional)</label>
          <input id="pl-p" type="date" value={prova} min={hoje} max={new Date(Date.parse(hoje) + 1100 * 86400000).toISOString().slice(0, 10)} onChange={e => { setProva(e.target.value); setOk(false); }} />
        </div>
        {erro && <p className="erro" role="alert">{erro}</p>}
        {ok && <p className="sub" role="status">Plano salvo.</p>}
        <button className="btn pri" disabled={pend || !ativo}>{pend ? 'Salvando…' : 'Salvar meu plano'}</button>
        {faltam !== null && faltam >= 0 && <div className="pl-cont"><b>{faltam}</b><span>{faltam === 1 ? 'dia' : 'dias'} para a prova</span></div>}
      </form>

      <div className="pl-semana">
        <div className="card pl-resumo">
          <div><small>Planejado</small><b>{fmt(planejado)}</b></div>
          <div><small>Feito</small><b>{fmt(feito)}</b></div>
          <div className="pl-barra" role="img" aria-label={`${planejado ? Math.round(feito * 100 / planejado) : 0}% do plano cumprido`}><i style={{ width: `${planejado ? Math.min(100, feito * 100 / planejado) : 0}%` }} /></div>
        </div>
        <p className="sub">Cada dia tem no mínimo 20 minutos e no máximo 8 horas, e o último dia inclui 15 minutos de revisão — por isso o total pode ficar um pouco diferente das horas que você escolheu.</p>
        {!dias.length && <div className="card"><div className="empty">Marque pelo menos um dia para montar o plano.</div></div>}
        {semana.filter(d => d.blocos.length).map(d => {
          const f = feitos[d.data] ?? 0, hojeDia = d.data === hoje;
          return (
            <div key={d.data} className={'card pl-dia' + (hojeDia ? ' hoje' : '')}>
              <div className="pl-cab">
                <b>{hojeDia ? 'Hoje' : LONGOS[d.diaSemana]}</b><small>{d.data.slice(8)}/{d.data.slice(5, 7)}</small>
                <span className="pl-tot">{f > 0 ? `${fmt(f)} de ` : ''}{fmt(d.minutos)}</span>
              </div>
              <ul className="pl-blocos">
                {d.blocos.map((b, i) => <li key={i} className={b.tipo === 'revisao' ? 'rev' : ''}><span>{b.materia}</span><small>{fmt(b.minutos)}</small></li>)}
              </ul>
            </div>
          );
        })}
        {!discs.length && <p className="sub">Quando suas trilhas tiverem aulas pendentes, o plano divide o tempo entre as disciplinas.</p>}
      </div>
    </div>
  );
}
