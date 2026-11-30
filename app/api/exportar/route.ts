import { NextResponse, type NextRequest } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';
import { riscoDe } from '@/lib/risco';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Exportação em CSV (abre no Excel) só para a gestão: ?tipo=alunos | simulados | estudo
const sp = (d: string | null) => (d ? new Date(d).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '');
// Células que começam com = + - @ viram texto (evita fórmula maliciosa no Excel).
const cel = (v: unknown) => {
  let s = v === null || v === undefined ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};
const csv = (cab: string[], linhas: unknown[][]) => '﻿' + [cab, ...linhas].map(l => l.map(cel).join(';')).join('\r\n') + '\r\n';

// O Supabase devolve no máximo 1000 linhas por pedido: busca em páginas.
async function todas(pagina: (de: number, ate: number) => PromiseLike<{ data: any[] | null; error: any }>, max = 40): Promise<any[]> {
  const out: any[] = [];
  for (let i = 0; i < max; i++) {
    const { data, error } = await pagina(i * 1000, i * 1000 + 999);
    if (error) throw new Error(error.message);
    out.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return out;
}

export async function GET(req: NextRequest) {
  const db = await supabaseServer();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return new NextResponse('Entre na plataforma.', { status: 401 });
  const { data: eu } = await db.from('profiles').select('papel,status').eq('id', user.id).single();
  if (!eu || eu.status !== 'ativo' || eu.papel !== 'gestao') return new NextResponse('Apenas a gestão pode exportar.', { status: 403 });

  const tipo = req.nextUrl.searchParams.get('tipo') ?? '';
  if (!['alunos', 'simulados', 'estudo'].includes(tipo)) return new NextResponse('Pedido inválido.', { status: 400 });

  try {
    await db.rpc('registrar_auditoria', { p_acao: 'Exportação de dados (CSV)', p_alvo: tipo, p_detalhe: null });
    const { data: turmas } = await db.from('turmas').select('id,nome');
    const turma = new Map((turmas ?? []).map(t => [t.id, t.nome]));
    let corpo = '';

    if (tipo === 'alunos') {
      const [painel, perfis] = await Promise.all([
        todas((a, b) => db.from('painel_alunos').select('*').order('nome').range(a, b)),
        todas((a, b) => db.from('profiles').select('id,matricula').eq('papel', 'aluno').range(a, b)),
      ]);
      const mat = new Map(perfis.map((p: any) => [p.id, p.matricula]));
      corpo = csv(['Nome', 'Turma', 'Matrícula', 'Estudo na semana (min)', 'Meta semanal (min)', 'Média nos simulados', 'Último estudo', 'Situação'],
        painel.map((a: any) => [a.nome, turma.get(a.turma_id) ?? 'Sem turma', mat.get(a.id) ?? '', a.min_semana, a.meta_semanal_min, a.media ?? '', sp(a.ultimo_estudo), riscoDe(a.ultimo_estudo, a.min_semana, a.meta_semanal_min).rotulo]));
    }

    if (tipo === 'simulados') {
      const perfis = await todas((a, b) => db.from('profiles').select('id,nome,turma_id').eq('papel', 'aluno').range(a, b));
      const quem = new Map(perfis.map((p: any) => [p.id, p]));
      const base = (cols: string) => todas((a, b) => db.from('tentativas').select(cols).not('finalizada_em', 'is', null).order('finalizada_em', { ascending: false }).range(a, b));
      let tent: any[]; let comSaidas = true;
      try { tent = await base('id,aluno_id,treino,nota,acertos,total,iniciada_em,finalizada_em,saidas,fora_seg,simulados(titulo)'); }
      catch { comSaidas = false; tent = await base('id,aluno_id,treino,nota,acertos,total,iniciada_em,finalizada_em,simulados(titulo)'); }
      const cab = ['Aluno', 'Turma', 'Simulado', 'Tipo', 'Nota (0-1000)', 'Acertos', 'Total de questões', 'Início', 'Entrega', ...(comSaidas ? ['Saídas da tela', 'Minutos fora da tela'] : [])];
      corpo = csv(cab, tent.map((t: any) => {
        const p: any = quem.get(t.aluno_id);
        return [p?.nome ?? '', turma.get(p?.turma_id) ?? 'Sem turma', t.simulados?.titulo ?? '', t.treino ? 'Treino' : 'Oficial', t.treino ? '' : t.nota ?? '', t.acertos ?? '', t.total ?? '', sp(t.iniciada_em), sp(t.finalizada_em),
          ...(comSaidas ? [t.saidas ?? 0, Math.round((t.fora_seg ?? 0) / 60)] : [])];
      }));
    }

    if (tipo === 'estudo') {
      const desde = new Date(Date.now() - 120 * 86400000).toISOString();
      const [perfis, sess] = await Promise.all([
        todas((a, b) => db.from('profiles').select('id,nome,turma_id').eq('papel', 'aluno').range(a, b)),
        todas((a, b) => db.from('sessoes_estudo').select('aluno_id,minutos,origem,feito_em').gte('feito_em', desde).order('feito_em', { ascending: false }).range(a, b)),
      ]);
      const quem = new Map(perfis.map((p: any) => [p.id, p]));
      const origem: Record<string, string> = { foco: 'Bloco de foco', simulado: 'Simulado', aula: 'Aula ou apostila' };
      corpo = csv(['Aluno', 'Turma', 'Origem', 'Minutos', 'Data'],
        sess.map((s: any) => { const p: any = quem.get(s.aluno_id); return [p?.nome ?? '', turma.get(p?.turma_id) ?? 'Sem turma', origem[s.origem] ?? s.origem, s.minutos, sp(s.feito_em)]; }));
    }

    const dia = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
    return new NextResponse(corpo, { headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="avanca-enem-${tipo}-${dia}.csv"`,
      'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
    } });
  } catch {
    return new NextResponse('Não foi possível gerar o arquivo agora. Tente de novo.', { status: 500 });
  }
}
