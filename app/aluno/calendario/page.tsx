import { exigirPerfil } from '@/lib/sessao';
import { carregarTrilhas, rotuloTipo } from '@/lib/trilha';
import { hrefItem } from '@/components/Linha';
import { Cab } from '@/components/Painel';
import { Calendario, type Evento } from './Calendario';

export const dynamic = 'force-dynamic';

// Calendário de prazos do aluno: aulas e apostilas das trilhas, simulados e temas de redação com data.
export default async function CalendarioPage() {
  const { perfil, db } = await exigirPerfil('aluno');
  const [{ disciplinas }, { data: sims }, { data: tent }, { data: temas }, { data: reds }] = await Promise.all([
    carregarTrilhas(db, perfil),
    db.from('simulados').select('id,titulo,simulado_turmas(prazo)'),
    db.from('tentativas').select('simulado_id').eq('aluno_id', perfil.id).eq('treino', false).not('finalizada_em', 'is', null),
    db.from('redacao_temas').select('id,titulo,prazo').not('prazo', 'is', null),
    db.from('redacoes').select('tema_id,status').eq('aluno_id', perfil.id),
  ]);
  const eventos: Evento[] = [];
  const simsNaTrilha = new Set<string>();
  for (const d of disciplinas) for (const i of d.itens) {
    if (i.tipo === 'sim' && i.simulado_id) simsNaTrilha.add(i.simulado_id);
    if (!i.prazo) continue;
    eventos.push({ id: 'i' + i.id, data: i.prazo, titulo: i.titulo, sub: `${rotuloTipo[i.tipo]} · ${i.disciplina}`, tipo: i.tipo === 'video' ? 'aula' : i.tipo === 'pdf' ? 'apostila' : 'simulado', feito: i.concluido, href: hrefItem(i) });
  }
  const feitos = new Set((tent ?? []).map((t: any) => t.simulado_id));
  for (const s of (sims ?? []) as any[]) {
    const prazo = s.simulado_turmas?.[0]?.prazo; if (!prazo || simsNaTrilha.has(s.id)) continue;
    eventos.push({ id: 's' + s.id, data: prazo, titulo: s.titulo, sub: 'Simulado', tipo: 'simulado', feito: feitos.has(s.id), href: `/aluno/simulados/${s.id}` });
  }
  const enviadas = new Set((reds ?? []).filter((r: any) => r.status !== 'rascunho').map((r: any) => r.tema_id));
  for (const t of (temas ?? []) as any[]) eventos.push({ id: 'r' + t.id, data: t.prazo, titulo: t.titulo, sub: 'Redação', tipo: 'redacao', feito: enviadas.has(t.id), href: `/aluno/redacao/${t.id}` });
  const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  const pend = eventos.filter(e => !e.feito);
  return (
    <>
      <Cab titulo="Calendário" sub="Seus prazos de aulas, apostilas, simulados e redações."
        info={[['Atrasados', pend.filter(e => e.data < hoje).length], ['Próximos 7 dias', pend.filter(e => e.data >= hoje && e.data <= somar(hoje, 7)).length]]} />
      <Calendario eventos={eventos} hoje={hoje} />
    </>
  );
}
function somar(iso: string, d: number) { const t = new Date(iso + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + d); return t.toISOString().slice(0, 10); }
