'use client';
import { useEffect, useRef, useState } from 'react';
import { Calu, type Humor } from './Calu';
import type { Fantasia } from '@/lib/fantasias';

const FALAS = ['Oi! 👋', 'Bora estudar!', 'Você consegue!', 'Cócegas! 😄', 'Um cartão de cada vez.', 'Tô torcendo por você!', 'Eita, que bom te ver!', 'Água e foco!'];

// Calu que reage: inclina seguindo o ponteiro (efeito 3D), pula e fala quando tocado.
// `reacao` muda de valor sempre que o aluno faz algo (acertou, errou...) e o Calu reage na hora.
export function CaluVivo({ humor = 'feliz', tamanho = 140, reacao, falas = FALAS, fantasia, lado = 'centro' }: {
  lado?: 'centro' | 'direita' | 'esquerda'; fantasia?: Fantasia; humor?: Humor; tamanho?: number; reacao?: { tipo: 'pulo' | 'treme'; fala?: string; n: number } | null; falas?: string[];
}) {
  const alvo = useRef<HTMLDivElement>(null);
  const [anim, setAnim] = useState(''); const [fala, setFala] = useState(''); const [humorTmp, setHumorTmp] = useState<Humor | null>(null);
  const tFala = useRef<ReturnType<typeof setTimeout>>(undefined); const tAnim = useRef<ReturnType<typeof setTimeout>>(undefined);

  function reagir(tipo: 'pulo' | 'treme', texto?: string, h?: Humor) {
    setAnim(''); requestAnimationFrame(() => setAnim(tipo === 'pulo' ? 'calu-pulo' : 'calu-treme'));
    if (h) setHumorTmp(h);
    if (texto) setFala(texto);
    clearTimeout(tFala.current); clearTimeout(tAnim.current);
    tFala.current = setTimeout(() => setFala(''), 2200);
    tAnim.current = setTimeout(() => { setAnim(''); setHumorTmp(null); }, 1400);
  }
  useEffect(() => { if (reacao) reagir(reacao.tipo, reacao.fala, reacao.tipo === 'pulo' ? 'empolgado' : 'triste'); /* eslint-disable-next-line */ }, [reacao?.n]);
  useEffect(() => () => { clearTimeout(tFala.current); clearTimeout(tAnim.current); }, []);

  function inclinar(e: React.PointerEvent) {
    const el = alvo.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width - .5) * 2, y = ((e.clientY - r.top) / r.height - .5) * 2;
    el.style.transform = `rotateY(${Math.max(-1, Math.min(1, x)) * 14}deg) rotateX(${Math.max(-1, Math.min(1, y)) * -10}deg)`;
  }
  const soltar = () => { if (alvo.current) alvo.current.style.transform = ''; };

  return (
    <div className={'calu-wrap calu-' + lado}>
      <span className="calu-fala-area" role="status" aria-live="polite">{fala && <span className="calu-fala">{fala}</span>}</span>
      <button type="button" className="calu-vivo" aria-label="Fazer carinho no Calu" onPointerMove={inclinar} onPointerLeave={soltar} onPointerUp={soltar}
        onClick={() => reagir('pulo', falas[Math.floor(Math.random() * falas.length)], 'empolgado')}>
        <div ref={alvo} className="calu-vivo-in"><div className={anim}><Calu humor={humorTmp ?? humor} tamanho={tamanho} decorativo fantasia={fantasia} /></div></div>
      </button>
    </div>
  );
}
