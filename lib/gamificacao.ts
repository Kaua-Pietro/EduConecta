import type { Humor } from '@/components/Calu';

// Gamificação do Avança ENEM: Calu, o calango. Os pontos (XP) vêm do banco (migração 0022); aqui ficam só regras de exibição.
export type Resumo = {
  total: number; semana: number; hoje: number;
  tipos: Record<string, number>; tipos_hoje: Record<string, number>; tipos_semana: Record<string, number>;
  dias_semana: number; sequencia: number; melhor_sequencia: number; dias_sem_estudar: number | null;
};
export type Mvp = { nome: string; xp: number; dias: number; eu: boolean } | null;

// Carrega o resumo do aluno logado. Se a migração 0022 não foi rodada, devolve null e a tela simplesmente não mostra a gamificação.
export async function carregarGamificacao(db: any): Promise<{ resumo: Resumo | null; mvp: Mvp }> {
  const [r, m] = await Promise.all([db.rpc('meu_xp'), db.rpc('mvp_da_semana')]);
  const resumo = !r.error && r.data ? (r.data as Resumo) : null;
  const mvp = !m.error && Array.isArray(m.data) && m.data[0] ? (m.data[0] as NonNullable<Mvp>) : null;
  return { resumo, mvp };
}

// ---- Níveis: o nível n começa em 75·n·(n−1) XP (nível 2 = 150, 3 = 450, 4 = 900, 5 = 1500...) ----
const TITULOS = ['Calanguinho', 'Curioso', 'Esforçado', 'Dedicado', 'Persistente', 'Veterano', 'Craque', 'Mestre da Caatinga', 'Lenda do ENEM'];
export function nivelDe(total: number) {
  let n = 1; while (75 * (n + 1) * n <= total) n++;
  const base = 75 * n * (n - 1), prox = 75 * (n + 1) * n;
  return { nivel: n, titulo: TITULOS[Math.min(n - 1, TITULOS.length - 1)], base, prox, falta: prox - total, pct: Math.round(((total - base) / (prox - base)) * 100) };
}

// ---- Missões (visuais; o progresso vem das contagens do dia/semana) ----
export type Missao = { id: string; texto: string; atual: number; meta: number };
const n = (o: Record<string, number> | undefined, ...k: string[]) => k.reduce((a, c) => a + (o?.[c] ?? 0), 0);
export function missoesDoDia(r: Resumo): Missao[] {
  return [
    { id: 'aula', texto: 'Conclua uma aula ou apostila', atual: Math.min(1, n(r.tipos_hoje, 'aula')), meta: 1 },
    { id: 'foco', texto: 'Faça um bloco de foco', atual: Math.min(1, n(r.tipos_hoje, 'foco')), meta: 1 },
    { id: 'cartao', texto: 'Revise 3 flashcards', atual: Math.min(3, n(r.tipos_hoje, 'cartao')), meta: 3 },
  ];
}
export function missoesDaSemana(r: Resumo): Missao[] {
  return [
    { id: 'sim', texto: 'Faça um simulado', atual: Math.min(1, n(r.tipos_semana, 'simulado', 'treino')), meta: 1 },
    { id: 'red', texto: 'Envie uma redação', atual: Math.min(1, n(r.tipos_semana, 'redacao')), meta: 1 },
    { id: 'dias', texto: 'Estude em 4 dias diferentes', atual: Math.min(4, r.dias_semana), meta: 4 },
  ];
}

// ---- Conquistas (calculadas a partir do histórico; sem tabela própria) ----
export type Conquista = { id: string; nome: string; desc: string; ok: (r: Resumo) => boolean; prog?: (r: Resumo) => [number, number] };
const cont = (tipo: string, meta: number) => (r: Resumo): [number, number] => [Math.min(meta, r.tipos[tipo] ?? 0), meta];
export const CONQUISTAS: Conquista[] = [
  { id: 'a1', nome: 'Primeiro passo', desc: 'Conclua sua primeira aula', ok: r => (r.tipos.aula ?? 0) >= 1 },
  { id: 'a10', nome: 'Pegando o ritmo', desc: 'Conclua 10 aulas ou apostilas', ok: r => (r.tipos.aula ?? 0) >= 10, prog: cont('aula', 10) },
  { id: 'a50', nome: 'Rato de trilha', desc: 'Conclua 50 aulas ou apostilas', ok: r => (r.tipos.aula ?? 0) >= 50, prog: cont('aula', 50) },
  { id: 's1', nome: 'Hora da prova', desc: 'Entregue seu primeiro simulado', ok: r => (r.tipos.simulado ?? 0) >= 1 },
  { id: 's5', nome: 'Calejado', desc: 'Entregue 5 simulados', ok: r => (r.tipos.simulado ?? 0) >= 5, prog: cont('simulado', 5) },
  { id: 't5', nome: 'Treino é treino', desc: 'Faça 5 treinos', ok: r => (r.tipos.treino ?? 0) >= 5, prog: cont('treino', 5) },
  { id: 'r1', nome: 'Pena afiada', desc: 'Envie sua primeira redação', ok: r => (r.tipos.redacao ?? 0) >= 1 },
  { id: 'r5', nome: 'Escritor', desc: 'Envie 5 redações', ok: r => (r.tipos.redacao ?? 0) >= 5, prog: cont('redacao', 5) },
  { id: 'f10', nome: 'Foco total', desc: 'Faça 10 blocos de foco', ok: r => (r.tipos.foco ?? 0) >= 10, prog: cont('foco', 10) },
  { id: 'c50', nome: 'Memória de elefante', desc: 'Revise 50 vezes seus flashcards', ok: r => (r.tipos.cartao ?? 0) >= 50, prog: cont('cartao', 50) },
  { id: 'q3', nome: 'Sequência de 3', desc: 'Estude 3 dias seguidos', ok: r => r.melhor_sequencia >= 3, prog: r => [Math.min(3, r.melhor_sequencia), 3] },
  { id: 'q7', nome: 'Semana perfeita', desc: 'Estude 7 dias seguidos', ok: r => r.melhor_sequencia >= 7, prog: r => [Math.min(7, r.melhor_sequencia), 7] },
  { id: 'q30', nome: 'Imparável', desc: 'Estude 30 dias seguidos', ok: r => r.melhor_sequencia >= 30, prog: r => [Math.min(30, r.melhor_sequencia), 30] },
  { id: 'n5', nome: 'Nível 5', desc: 'Chegue ao nível 5', ok: r => nivelDe(r.total).nivel >= 5, prog: r => [Math.min(5, nivelDe(r.total).nivel), 5] },
];

// ---- O que o Calu diz (muda conforme a situação; o texto é o mesmo o dia todo para não "piscar") ----
export function falaDoCalu(r: Resumo, hora: number, nome: string, mvp: Mvp): { humor: Humor; texto: string } {
  const missoes = missoesDoDia(r);
  if (r.total === 0) return { humor: 'empolgado', texto: `Oi, ${nome}! Eu sou o Calu. Cada aula, simulado e redação vira XP. Bora começar?` };
  if (mvp?.eu) return { humor: 'empolgado', texto: `Você foi o MVP da semana passada! Eu sabia que você ia longe, ${nome}.` };
  if (hora >= 23 || hora < 5) return { humor: 'sono', texto: 'Já é tarde… descansar também faz parte de aprender. Boa noite!' };
  if (missoes.every(m => m.atual >= m.meta)) return { humor: 'empolgado', texto: 'Missões do dia completas! Tô orgulhoso. Amanhã tem mais.' };
  if (r.hoje > 0) {
    return r.sequencia >= 3
      ? { humor: 'empolgado', texto: `${r.sequencia} dias seguidos! O Calu tá impressionado com você.` }
      : { humor: 'feliz', texto: 'Boa! Você já garantiu a sequência de hoje. Que tal mais uma?' };
  }
  if (r.dias_sem_estudar !== null && r.dias_sem_estudar >= 3) return { humor: 'triste', texto: `O Calu tá com saudade, ${nome}… Volta com uma aula rapidinha?` };
  if (r.sequencia > 0) {
    return hora >= 18
      ? { humor: 'pensativo', texto: `Ei… sua sequência de ${r.sequencia} ${r.sequencia > 1 ? 'dias' : 'dia'} acaba hoje. Uma aula já salva ela!` }
      : { humor: 'feliz', texto: `Bom dia! Sua sequência de ${r.sequencia} ${r.sequencia > 1 ? 'dias' : 'dia'} depende de você hoje.` };
  }
  return { humor: 'feliz', texto: `Bora, ${nome}? Uma aula já começa sua sequência.` };
}

export const horaBrasilia = () => new Date(Date.now() - 3 * 3600000).getUTCHours();
