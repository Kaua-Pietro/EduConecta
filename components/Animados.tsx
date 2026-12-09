'use client';
// Pequenas animações de recompensa. Tudo respeita "reduzir movimento" do sistema do aluno e funciona sem JavaScript
// (o servidor já entrega o valor final; a animação só acontece depois que a página abre).
import { useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';

// useLayoutEffect antes da pintura evita o "piscar" do número final; no servidor cai para useEffect.
const useAntes = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const reduzido = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
// Lembra no navegador; se o armazenamento estiver bloqueado (aba privada), lembra só até fechar a aba, para não repetir a cada página.
const memoria = new Map<string, string>();
const guardar = (k: string, v?: string): string | null => {
  try { if (v === undefined) return localStorage.getItem(k) ?? memoria.get(k) ?? null; localStorage.setItem(k, v); } catch { if (v === undefined) return memoria.get(k) ?? null; }
  if (v !== undefined) memoria.set(k, v); return null;
};

// Número que conta de 0 até o valor.
export function ContaAte({ valor, ms = 900, sufixo = '' }: { valor: number; ms?: number; sufixo?: string }) {
  const [v, setV] = useState(valor);
  useAntes(() => {
    if (reduzido() || !Number.isFinite(valor) || valor <= 0) { setV(valor); return; }
    let raf = 0; const ini = performance.now();
    const passo = (agora: number) => { const f = Math.min(1, (agora - ini) / ms); setV(Math.round(valor * (1 - Math.pow(1 - f, 3)))); if (f < 1) raf = requestAnimationFrame(passo); };
    setV(0); raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [valor, ms]);
  return <><span aria-hidden="true">{v}{sufixo}</span><span className="sr">{valor}{sufixo}</span></>;
}

// Anel de progresso que fecha animado (sem JavaScript o anel fica vazio, mas o número do aproveitamento aparece no centro).
export function Anel({ pct, tamanho = 120, rotulo, children }: { pct: number; tamanho?: number; rotulo: string; children?: ReactNode }) {
  const p = Math.max(0, Math.min(100, pct)), r = 52, c = 2 * Math.PI * r;
  const [cheio, setCheio] = useState(false);
  useEffect(() => { const id = requestAnimationFrame(() => setCheio(true)); return () => cancelAnimationFrame(id); }, []);
  return (
    <div className="anel" style={{ width: tamanho, height: tamanho }} role="img" aria-label={rotulo}>
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r={r} className="anel-fundo" />
        <circle cx="60" cy="60" r={r} opacity={p > 0 ? 1 : 0} className={`anel-valor${p >= 70 ? ' ok' : ''}`} strokeDasharray={c} strokeDashoffset={cheio ? c * (1 - p / 100) : c} transform="rotate(-90 60 60)" />
      </svg>
      <div className="anel-centro">{children}</div>
    </div>
  );
}

// Chuva de confete (decorativa).
export function Confete({ qtd = 40 }: { qtd?: number }) {
  const pecas = useMemo(() => Array.from({ length: qtd }, (_, i) => ({ i, x: Math.random() * 100, d: 1.8 + Math.random() * 1.6, a: Math.random() * 0.5, r: Math.random() * 720 - 360, h: Math.floor(Math.random() * 360) })), [qtd]);
  return <div className="confete" aria-hidden="true">{pecas.map(p => <i key={p.i} style={{ left: `${p.x}%`, animationDuration: `${p.d}s`, animationDelay: `${p.a}s`, background: `hsl(${p.h} 85% 60%)`, ['--r' as string]: `${p.r}deg` }} />)}</div>;
}

// Confete que aparece uma vez por chave (não repete se o aluno recarregar a página).
export function ConfeteUmaVez({ chave }: { chave: string }) {
  const [mostra, setMostra] = useState(false);
  useEffect(() => {
    if (reduzido() || guardar(`avn-c-${chave}`)) return;
    guardar(`avn-c-${chave}`, '1'); setMostra(true);
  }, [chave]);
  useEffect(() => { if (!mostra) return; const id = setTimeout(() => setMostra(false), 4200); return () => clearTimeout(id); }, [mostra]);
  return mostra ? <Confete /> : null;
}

// Chama da sequência: acesa e tremulando quando o aluno já estudou hoje; apagada quando a sequência está em risco.
export function Chama({ ativa }: { ativa: boolean }) {
  return (
    <svg className={`chama${ativa ? ' acesa' : ''}`} viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path className="chama-ext" d="M12 2c1 3.5 5 5.5 5 10.5A5 5 0 0 1 12 18a5 5 0 0 1-5-5.5c0-2 1-3.2 2-4.2.3 1.2.9 2 1.7 2.4C10.2 8 10.5 4.5 12 2z" />
      <path className="chama-int" d="M12 12c.8 1.2 2 1.8 2 3.2a2 2 0 0 1-4 0c0-1.2 1.2-1.8 2-3.2z" />
    </svg>
  );
}

// Celebra quando o aluno sobe de nível ou conclui missões desde a última visita. Na primeira visita só guarda os valores.
export function Celebracao({ chave, nivel, titulo, feitas, total, dia }: { chave: string; nivel: number; titulo: string; feitas: number; total: number; dia: string }) {
  const [msg, setMsg] = useState<{ t: string; s: string } | null>(null);
  useEffect(() => {
    const kn = `avn-n-${chave}`, km = `avn-m-${chave}-${dia}`;
    const antes = guardar(kn), antesM = guardar(km);
    let m: { t: string; s: string } | null = null;
    if (antes !== null && Number(antes) < nivel) m = { t: `Subiu para o nível ${nivel}!`, s: titulo };
    else if (feitas > Number(antesM ?? 0)) m = feitas >= total ? { t: 'Todas as missões do dia!', s: 'Muito bem. Amanhã tem mais.' } : { t: 'Missão concluída!', s: `${feitas} de ${total} hoje` };
    guardar(kn, String(nivel)); guardar(km, String(feitas));
    if (!m) return;
    setMsg(m);
  }, [chave, nivel, titulo, feitas, total, dia]);
  // O aviso some sozinho; o temporizador depende só da mensagem, então não se perde se o efeito acima rodar de novo.
  useEffect(() => { if (!msg) return; const id = setTimeout(() => setMsg(null), 4600); return () => clearTimeout(id); }, [msg]);
  return (
    <>
      <div className="sr" role="status" aria-live="polite">{msg ? `${msg.t} ${msg.s}` : ''}</div>
      {msg && <><Confete qtd={50} /><div className="celebra" aria-hidden="true"><b>{msg.t}</b><span>{msg.s}</span></div></>}
    </>
  );
}
