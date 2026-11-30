'use client';
import { useRef, useState } from 'react';

// Gráficos de relatório desenhados como SVG simples: o mesmo desenho vai para a tela, para o PDF (impressão)
// e para a imagem PNG. As cores são fixas (fundo branco) para o arquivo sair igual em qualquer tema.

const FONTE = 'Inter, system-ui, -apple-system, "Segoe UI", Arial, sans-serif';
const COR = { tinta: '#1B1740', suave: '#67638C', linha: '#E7E5F4', trilho: '#EEEDF8', ok: '#12A66B', warn: '#F0A21A', bad: '#E5484D', roxo: '#5B3DF5', fundo: '#FFFFFF' };
const corNivel = (n: string) => (n === 'ok' ? COR.ok : n === 'warn' ? COR.warn : COR.bad);
const corte = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
export const fmtHM = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}min` : ''}` : `${m} min`);

const W = 1000, M = 40;

function Cabecalho({ titulo, sub, data, stats }: { titulo: string; sub: string; data: string; stats: [string, string][] }) {
  const larg = (W - 2 * M - 12 * (stats.length - 1)) / stats.length;
  return (
    <g fontFamily={FONTE}>
      <rect x={0} y={0} width={W} height={8} fill={COR.roxo} />
      <text x={M} y={52} fontSize={13} fontWeight={700} fill={COR.roxo} letterSpacing={1}>AVANÇA ENEM · RELATÓRIO DE DESEMPENHO</text>
      <text x={M} y={90} fontSize={30} fontWeight={800} fill={COR.tinta}>{corte(titulo, 44)}</text>
      <text x={M} y={116} fontSize={15} fill={COR.suave}>{corte(sub, 90)}</text>
      <text x={W - M} y={52} fontSize={13} fill={COR.suave} textAnchor="end">{data}</text>
      {stats.map(([rot, val], i) => (
        <g key={rot} transform={`translate(${M + i * (larg + 12)}, 138)`}>
          <rect width={larg} height={64} rx={12} fill="#F5F4FC" />
          <text x={14} y={24} fontSize={12} fill={COR.suave}>{rot}</text>
          <text x={14} y={50} fontSize={22} fontWeight={800} fill={COR.tinta}>{val}</text>
        </g>
      ))}
    </g>
  );
}

function Rodape({ y }: { y: number }) {
  return (
    <g fontFamily={FONTE}>
      <line x1={M} x2={W - M} y1={y - 22} y2={y - 22} stroke={COR.linha} />
      <text x={M} y={y} fontSize={12} fill={COR.suave}>Gerado pelo Avança ENEM · avancaenem.com.br</text>
    </g>
  );
}

export type LinhaAluno = { nome: string; min: number; meta: number; media: number | null; nivel: 'ok' | 'warn' | 'bad'; rotulo: string };

// Turma: uma linha por aluno com o estudo da semana (em % da meta) e a média nos simulados.
export function GraficoTurma({ id, titulo, data, linhas }: { id: string; titulo: string; data: string; linhas: LinhaAluno[] }) {
  const n = linhas.length;
  const noRitmo = linhas.filter(l => l.nivel === 'ok').length;
  const risco = linhas.filter(l => l.nivel === 'bad').length;
  const comMedia = linhas.filter(l => l.media !== null);
  const med = comMedia.length ? Math.round(comMedia.reduce((s, l) => s + (l.media as number), 0) / comMedia.length) : null;
  const estudoMedio = n ? Math.round(linhas.reduce((s, l) => s + l.min, 0) / n) : 0;
  const topo = 236, LH = 28, colNome = M, colBarra = 300, larB = 330, colTxt = colBarra + larB + 20;
  const H = topo + Math.max(1, n) * LH + 90;
  return (
    <svg id={id} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Relatório de desempenho da turma ${titulo}`} style={{ background: COR.fundo, display: 'block', borderRadius: 12 }}>
      <rect width={W} height={H} fill={COR.fundo} />
      <Cabecalho titulo={titulo} sub={`${n} aluno${n === 1 ? '' : 's'} · estudo da semana em relação à meta de cada um`} data={data}
        stats={[['Alunos', String(n)], ['Estudo médio na semana', fmtHM(estudoMedio)], ['Média nos simulados', med === null ? '—' : `${med} / 1000`], ['No ritmo', n ? `${Math.round((noRitmo / n) * 100)}%` : '—'], ['Em risco', String(risco)]]} />
      <g fontFamily={FONTE}>
        <text x={colNome} y={topo - 12} fontSize={12} fontWeight={700} fill={COR.suave}>ALUNO</text>
        <text x={colBarra} y={topo - 12} fontSize={12} fontWeight={700} fill={COR.suave}>ESTUDO NA SEMANA (% DA META)</text>
        <text x={colTxt} y={topo - 12} fontSize={12} fontWeight={700} fill={COR.suave}>TEMPO · MÉDIA · SITUAÇÃO</text>
        {n === 0 && <text x={M} y={topo + 28} fontSize={15} fill={COR.suave}>Nenhum aluno nesta turma ainda.</text>}
        {linhas.map((l, i) => {
          const y = topo + i * LH, pct = l.meta ? Math.min(1, l.min / l.meta) : 0;
          return (
            <g key={i} transform={`translate(0, ${y})`}>
              {i % 2 === 0 && <rect x={M - 10} y={-4} width={W - 2 * M + 20} height={LH} rx={6} fill="#FAFAFE" />}
              <text x={colNome} y={14} fontSize={14} fontWeight={600} fill={COR.tinta}>{corte(l.nome, 28)}</text>
              <rect x={colBarra} y={3} width={larB} height={12} rx={6} fill={COR.trilho} />
              <rect x={colBarra} y={3} width={Math.max(pct > 0 ? 6 : 0, larB * pct)} height={12} rx={6} fill={corNivel(l.nivel)} />
              <text x={colTxt} y={14} fontSize={13} fill={COR.tinta}>{fmtHM(l.min)} · {l.media === null ? 'sem simulado' : `${l.media}`}</text>
              <text x={W - M} y={14} fontSize={13} fontWeight={700} fill={corNivel(l.nivel)} textAnchor="end">{l.rotulo}</text>
            </g>
          );
        })}
      </g>
      <g transform={`translate(0, ${H - 28})`}><Rodape y={0} /></g>
      <g fontFamily={FONTE} fontSize={12} fill={COR.suave} transform={`translate(${W - M}, ${H - 28})`} textAnchor="end">
        <text>Em risco = 7+ dias sem estudar · Atenção = 3+ dias ou pouco estudo</text>
      </g>
    </svg>
  );
}

export type DadosAluno = {
  nome: string; turma: string; min: number; meta: number; media: number | null; nivel: 'ok' | 'warn' | 'bad'; rotulo: string; motivo: string;
  simulados: { titulo: string; nota: number; treino: boolean }[];
  disciplinas: { nome: string; feitos: number; total: number }[];
  redacoes: { titulo: string; nota: number | null }[];
};

// Aluno: estudo da semana, notas dos simulados e progresso nas trilhas.
export function GraficoAluno({ id, d, data }: { id: string; d: DadosAluno; data: string }) {
  const topo = 236, LH = 34;
  const sims = d.simulados.slice(0, 8), discs = d.disciplinas.slice(0, 10), reds = d.redacoes.slice(0, 5);
  const alturaSims = Math.max(1, sims.length) * LH + 90;
  const alturaDisc = Math.max(1, discs.length) * LH + 44;
  const alturaRed = Math.max(1, reds.length) * 28 + 44;
  const H = topo + alturaSims + alturaDisc + alturaRed + 70;
  const pct = d.meta ? Math.min(1, d.min / d.meta) : 0;
  const larB = 520, xB = 330;
  let y = topo;
  const yS = y; y += alturaSims;
  const yD = y; y += alturaDisc;
  const yR = y;
  return (
    <svg id={id} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Relatório de desempenho de ${d.nome}`} style={{ background: COR.fundo, display: 'block', borderRadius: 12 }}>
      <rect width={W} height={H} fill={COR.fundo} />
      <Cabecalho titulo={d.nome} sub={`${d.turma} · ${d.motivo}`} data={data}
        stats={[['Estudo na semana', fmtHM(d.min)], ['Meta semanal', fmtHM(d.meta)], ['Média nos simulados', d.media === null ? '—' : `${d.media} / 1000`], ['Situação', d.rotulo]]} />
      <g fontFamily={FONTE}>
        <text x={M} y={yS - 10} fontSize={12} fontWeight={700} fill={COR.suave}>META DA SEMANA</text>
        <rect x={M} y={yS} width={W - 2 * M} height={14} rx={7} fill={COR.trilho} />
        <rect x={M} y={yS} width={Math.max(pct > 0 ? 8 : 0, (W - 2 * M) * pct)} height={14} rx={7} fill={corNivel(d.nivel)} />
        <text x={W - M} y={yS + 34} fontSize={13} fill={COR.suave} textAnchor="end">{Math.round(pct * 100)}% da meta</text>
      </g>
      <g fontFamily={FONTE} transform={`translate(0, ${yS + 40})`}>
        <text x={M} y={20} fontSize={12} fontWeight={700} fill={COR.suave}>NOTAS NOS SIMULADOS (0 A 1000)</text>
        {sims.length === 0 && <text x={M} y={52} fontSize={14} fill={COR.suave}>Nenhum simulado feito ainda.</text>}
        {sims.map((s, i) => (
          <g key={i} transform={`translate(0, ${34 + i * LH})`}>
            <text x={M} y={14} fontSize={14} fontWeight={600} fill={COR.tinta}>{corte(s.titulo + (s.treino ? ' (treino)' : ''), 34)}</text>
            <rect x={xB} y={2} width={larB} height={14} rx={7} fill={COR.trilho} />
            <rect x={xB} y={2} width={Math.max(6, (larB * Math.min(1000, s.nota)) / 1000)} height={14} rx={7} fill={COR.roxo} />
            <text x={W - M} y={14} fontSize={14} fontWeight={800} fill={COR.tinta} textAnchor="end">{s.nota}</text>
          </g>
        ))}
      </g>
      <g fontFamily={FONTE} transform={`translate(0, ${yD})`}>
        <text x={M} y={20} fontSize={12} fontWeight={700} fill={COR.suave}>PROGRESSO NAS TRILHAS</text>
        {discs.length === 0 && <text x={M} y={52} fontSize={14} fill={COR.suave}>Sem conteúdo liberado para a turma.</text>}
        {discs.map((c, i) => {
          const p = c.total ? c.feitos / c.total : 0;
          return (
            <g key={i} transform={`translate(0, ${34 + i * LH})`}>
              <text x={M} y={14} fontSize={14} fontWeight={600} fill={COR.tinta}>{corte(c.nome, 34)}</text>
              <rect x={xB} y={2} width={larB} height={14} rx={7} fill={COR.trilho} />
              <rect x={xB} y={2} width={Math.max(p > 0 ? 6 : 0, larB * p)} height={14} rx={7} fill={COR.ok} />
              <text x={W - M} y={14} fontSize={14} fontWeight={800} fill={COR.tinta} textAnchor="end">{c.feitos}/{c.total}</text>
            </g>
          );
        })}
      </g>
      <g fontFamily={FONTE} transform={`translate(0, ${yR})`}>
        <text x={M} y={20} fontSize={12} fontWeight={700} fill={COR.suave}>REDAÇÕES</text>
        {reds.length === 0 && <text x={M} y={50} fontSize={14} fill={COR.suave}>Nenhuma redação enviada.</text>}
        {reds.map((r, i) => (
          <g key={i} transform={`translate(0, ${34 + i * 28})`}>
            <text x={M} y={14} fontSize={14} fill={COR.tinta}>{corte(r.titulo, 70)}</text>
            <text x={W - M} y={14} fontSize={14} fontWeight={800} fill={COR.tinta} textAnchor="end">{r.nota === null ? 'aguardando correção' : `${r.nota} / 1000`}</text>
          </g>
        ))}
      </g>
      <g transform={`translate(0, ${H - 28})`}><Rodape y={0} /></g>
    </svg>
  );
}

// Botões: salvar em PDF (impressão do navegador) e baixar a imagem PNG do gráfico.
export function Exportar({ alvo, arquivo }: { alvo: string; arquivo: string }) {
  const [msg, setMsg] = useState('');
  const ocupado = useRef(false);

  function baixarPNG() {
    if (ocupado.current) return;
    const svg = document.getElementById(alvo) as SVGSVGElement | null;
    if (!svg) return;
    ocupado.current = true; setMsg('Gerando imagem…');
    try {
      const vb = svg.viewBox.baseVal, escala = 2;
      const clone = svg.cloneNode(true) as SVGSVGElement;
      clone.setAttribute('width', String(vb.width)); clone.setAttribute('height', String(vb.height));
      clone.removeAttribute('style');
      const xml = new XMLSerializer().serializeToString(clone);
      const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }));
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas'); c.width = vb.width * escala; c.height = vb.height * escala;
        const ctx = c.getContext('2d')!; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        c.toBlob(b => {
          if (b) { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = arquivo + '.png'; document.body.appendChild(a); a.click(); a.remove(); setMsg('Imagem baixada.'); }
          else setMsg('Não foi possível gerar a imagem. Use "Salvar PDF".');
          ocupado.current = false;
        }, 'image/png');
      };
      img.onerror = () => { URL.revokeObjectURL(url); setMsg('Não foi possível gerar a imagem. Use "Salvar PDF".'); ocupado.current = false; };
      img.src = url;
    } catch { setMsg('Não foi possível gerar a imagem. Use "Salvar PDF".'); ocupado.current = false; }
  }

  function imprimir() {
    const antes = document.title; document.title = arquivo;
    const volta = () => { document.title = antes; window.removeEventListener('afterprint', volta); };
    window.addEventListener('afterprint', volta);
    window.print();
  }

  return (
    <div className="row no-print" style={{ gap: 8, flexWrap: 'wrap' }}>
      <button type="button" className="btn pri" onClick={imprimir}>Salvar PDF</button>
      <button type="button" className="btn" onClick={baixarPNG}>Baixar imagem (PNG)</button>
      {msg && <span className="sub" role="status" style={{ fontSize: 13 }}>{msg}</span>}
    </div>
  );
}
