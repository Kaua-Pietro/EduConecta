'use client';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '@/components/Icon';

export type Evento = { id: string; data: string; titulo: string; sub: string; tipo: 'aula' | 'apostila' | 'simulado' | 'redacao'; feito: boolean; href: string };
const SEMANA = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const TIPO: Record<Evento['tipo'], string> = { aula: 'Aula', apostila: 'Apostila', simulado: 'Simulado', redacao: 'Redação' };
const ICONE: Record<Evento['tipo'], string> = { aula: 'play', apostila: 'file', simulado: 'exam', redacao: 'file' };
const pad = (n: number) => String(n).padStart(2, '0');
const iso = (a: number, m: number, d: number) => `${a}-${pad(m + 1)}-${pad(d)}`;
const somar = (s: string, d: number) => { const t = new Date(s + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + d); return t.toISOString().slice(0, 10); };
const longa = (s: string) => new Date(s + 'T12:00:00Z').toLocaleDateString('pt-BR', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' });

export function Calendario({ eventos, hoje }: { eventos: Evento[]; hoje: string }) {
  const [sel, setSel] = useState(hoje);
  const [mes, setMes] = useState({ a: +hoje.slice(0, 4), m: +hoje.slice(5, 7) - 1 });
  const foco = useRef(false);
  const grade = useRef<HTMLDivElement>(null);

  const porDia = useMemo(() => { const m = new Map<string, Evento[]>(); for (const e of eventos) { const l = m.get(e.data) ?? []; l.push(e); m.set(e.data, l); } return m; }, [eventos]);
  const atrasados = useMemo(() => eventos.filter(e => !e.feito && e.data < hoje).sort((a, b) => a.data.localeCompare(b.data)), [eventos, hoje]);

  // Dias exibidos: começa na segunda-feira da semana do dia 1 e vai até completar semanas inteiras.
  const dias = useMemo(() => {
    const primeiro = new Date(Date.UTC(mes.a, mes.m, 1, 12)); const dow = (primeiro.getUTCDay() + 6) % 7;
    const total = new Date(Date.UTC(mes.a, mes.m + 1, 0, 12)).getUTCDate();
    const semanas = Math.ceil((dow + total) / 7);
    const ini = iso(mes.a, mes.m, 1);
    return Array.from({ length: semanas * 7 }, (_, k) => somar(ini, k - dow));
  }, [mes]);

  function ir(d: string, mover = true) {
    setSel(d); foco.current = mover;
    const a = +d.slice(0, 4), m = +d.slice(5, 7) - 1;
    if (a !== mes.a || m !== mes.m) setMes({ a, m });
  }
  function trocarMes(delta: number) {
    const d = new Date(Date.UTC(mes.a, mes.m + delta, 1, 12));
    setMes({ a: d.getUTCFullYear(), m: d.getUTCMonth() });
  }
  useEffect(() => { if (foco.current) { foco.current = false; grade.current?.querySelector<HTMLButtonElement>(`[data-d="${sel}"]`)?.focus(); } });
  function teclas(e: React.KeyboardEvent) {
    const passo = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 } as Record<string, number>)[e.key];
    if (passo) { e.preventDefault(); ir(somar(sel, passo)); }
  }

  const doDia = (porDia.get(sel) ?? []).slice().sort((a, b) => +a.feito - +b.feito);
  const nomeMes = new Date(Date.UTC(mes.a, mes.m, 1, 12)).toLocaleDateString('pt-BR', { timeZone: 'UTC', month: 'long', year: 'numeric' });

  return (
    <div className="cal-wrap">
      <section className="card cal" aria-label="Calendário do mês">
        <div className="cal-top">
          <button type="button" className="btn sm" onClick={() => trocarMes(-1)} aria-label="Mês anterior"><Icon n="left" s={14} /></button>
          <h2 className="h2 cal-mes cal-pri" aria-live="polite">{nomeMes}</h2>
          <button type="button" className="btn sm" onClick={() => trocarMes(1)} aria-label="Próximo mês"><Icon n="right" s={14} /></button>
        </div>
        <div className="cal-sem" aria-hidden="true">{SEMANA.map(s => <span key={s}>{s}</span>)}</div>
        <div className="cal-grade" ref={grade} onKeyDown={teclas} role="group" aria-label={`Dias de ${nomeMes}`}>
          {dias.map(d => {
            const ev = porDia.get(d) ?? []; const fora = +d.slice(5, 7) - 1 !== mes.m;
            const pend = ev.filter(e => !e.feito).length;
            const tipos = [...new Set(ev.map(e => e.tipo))].slice(0, 4);
            return (
              <button key={d} type="button" data-d={d} tabIndex={d === sel ? 0 : -1} onClick={() => ir(d, false)}
                className={`cal-dia${fora ? ' cal-fora' : ''}${d === sel ? ' cal-sel' : ''}${d === hoje ? ' cal-hoje' : ''}`}
                aria-pressed={d === sel} aria-current={d === hoje ? 'date' : undefined}
                aria-label={`${longa(d)}${ev.length ? `, ${ev.length} compromisso${ev.length > 1 ? 's' : ''}${pend ? `, ${pend} pendente${pend > 1 ? 's' : ''}` : ', tudo feito'}` : ''}`}>
                <span className="cal-n">{+d.slice(8)}</span>
                <span className="cal-pts" aria-hidden="true">{tipos.map(t => <i key={t} className={`pt t-${t}${ev.filter(e => e.tipo === t).every(e => e.feito) ? ' feito' : d < hoje ? ' atraso' : ''}`} />)}</span>
              </button>
            );
          })}
        </div>
        <div className="cal-rodape">
          <ul className="cal-leg" aria-label="Legenda">
            {(Object.keys(TIPO) as Evento['tipo'][]).map(t => <li key={t}><i className={`pt t-${t}`} /> {TIPO[t]}</li>)}
          </ul>
          <button type="button" className="btn sm" onClick={() => ir(hoje, false)}>Ir para hoje</button>
        </div>
      </section>

      <div className="stack">
        <section className="card" aria-label={`Compromissos de ${longa(sel)}`}>
          <h2 className="h2 cal-pri">{longa(sel)}</h2>
          <div className="list" style={{ marginTop: 8 }}>
            {doDia.length ? doDia.map(e => <Linha key={e.id} e={e} />)
              : <div className="empty">{sel === hoje ? 'Nada com prazo para hoje.' : 'Nada com prazo neste dia.'}</div>}
          </div>
        </section>
        {atrasados.length > 0 && (
          <section className="card" aria-label="Atrasados">
            <h2 className="h2">Atrasados ({atrasados.length})</h2>
            <div className="list" style={{ marginTop: 8 }}>{atrasados.slice(0, 8).map(e => <Linha key={e.id} e={e} data />)}</div>
          </section>
        )}
      </div>
    </div>
  );
}

function Linha({ e, data = false }: { e: Evento; data?: boolean }) {
  return (
    <Link href={e.href} className="li">
      <span className={`cal-ic t-${e.tipo}`}><Icon n={e.feito ? 'check' : ICONE[e.tipo]} s={16} /></span>
      <div className="tx"><b style={e.feito ? { textDecoration: 'line-through', opacity: .7 } : undefined}>{e.titulo}</b>
        <small>{e.sub}{data ? ` · ${new Date(e.data + 'T12:00:00Z').toLocaleDateString('pt-BR', { timeZone: 'UTC', day: '2-digit', month: 'short' }).replace('.', '')}` : ''}{e.feito ? ' · feito' : ''}</small></div>
    </Link>
  );
}
