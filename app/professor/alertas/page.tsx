import Link from 'next/link';
import { exigirPerfil } from '@/lib/sessao';
import { Cab } from '@/components/Painel';

export const dynamic = 'force-dynamic';

type Alertas = {
  alunos_ativos: number; sumidos_total: number;
  sumidos: { id: string; nome: string; turma: string | null; dias: number | null }[];
  turmas_baixas: { id: string; nome: string; alunos: number; ativos: number }[];
  questoes_dificeis: { id: string; enunciado: string; competencia: string | null; disciplina: string; respostas: number; erros: number }[];
};

// Alertas: o que merece atenção agora. Professor vê só as suas turmas; gestão vê a escola toda (a regra está no banco).
export default async function AlertasPage() {
  const { db } = await exigirPerfil();
  const { data, error } = await db.rpc('alertas_equipe');
  if (error) return (<><Cab titulo="Alertas" /><div className="card"><p className="sub">O painel de alertas ainda não foi ativado no banco de dados (migração 0028).</p></div></>);
  const a = data as Alertas | null;
  if (!a) return (<><Cab titulo="Alertas" /><div className="card"><div className="empty">Sem dados para mostrar.</div></div></>);
  const tudoOk = a.sumidos_total === 0 && a.turmas_baixas.length === 0 && a.questoes_dificeis.length === 0;
  return (
    <>
      <Cab titulo="Alertas" sub="O que merece sua atenção agora, com base nos últimos 7 dias."
        info={[['Alunos ativos', a.alunos_ativos], ['Sem estudar há 7+ dias', a.sumidos_total], ['Turmas com pouca participação', a.turmas_baixas.length], ['Questões com muitos erros', a.questoes_dificeis.length]]} />
      {tudoOk && <div className="card"><div className="empty">Tudo no ritmo: nenhum alerta no momento.</div></div>}
      {a.turmas_baixas.length > 0 && (
        <div className="card"><h2 className="h2">Turmas com pouca participação</h2>
          <p className="sub">Menos da metade dos alunos estudou nos últimos 7 dias.</p>
          <div className="list">{a.turmas_baixas.map(t => (
            <Link key={t.id} href={`/professor?turma=${t.id}`} className="li"><div className="tx"><b>{t.nome}</b><small>{t.ativos} de {t.alunos} alunos estudaram na semana</small></div><b className="mono">{Math.round((t.ativos / t.alunos) * 100)}%</b></Link>
          ))}</div></div>
      )}
      {a.sumidos_total > 0 && (
        <div className="card"><h2 className="h2">Alunos sem estudar há 7 dias ou mais</h2>
          <p className="sub">{a.sumidos_total > a.sumidos.length ? `Mostrando ${a.sumidos.length} de ${a.sumidos_total}, dos mais sumidos para os mais recentes.` : 'Dos mais sumidos para os mais recentes.'}</p>
          <div className="list">{a.sumidos.map(s => (
            <Link key={s.id} href={`/professor/aluno/${s.id}`} className="li"><div className="tx"><b>{s.nome}</b><small>{s.turma ?? 'Sem turma'}</small></div><span className="pill bad">{s.dias == null ? 'Nunca estudou' : `${s.dias} dias`}</span></Link>
          ))}</div></div>
      )}
      {a.questoes_dificeis.length > 0 && (
        <div className="card"><h2 className="h2">Questões com muitos erros</h2>
          <p className="sub">60% ou mais de erro nos simulados oficiais (mínimo de 5 respostas). Vale retomar o conteúdo em aula.</p>
          <div className="list">{a.questoes_dificeis.map(q => (
            <div key={q.id} className="li"><div className="tx"><b>{q.enunciado}</b><small>{q.disciplina}{q.competencia ? ` · ${q.competencia}` : ''} · {q.erros} erros em {q.respostas} respostas</small></div><b className="mono">{Math.round((q.erros / q.respostas) * 100)}%</b></div>
          ))}</div></div>
      )}
    </>
  );
}
