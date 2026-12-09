import { exigirPerfil } from '@/lib/sessao';
import { carregarTrilhas } from '@/lib/trilha';
import { Cab } from '@/components/Painel';
import { Plano } from './Plano';

export const dynamic = 'force-dynamic';

// Plano de estudos: distribui as horas da semana entre as disciplinas, dando mais tempo às que têm mais coisa pendente na trilha.
export default async function PlanoPage() {
  const { perfil, db } = await exigirPerfil('aluno');
  const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  const desde = new Date(Date.now() - 8 * 86400000).toISOString();
  const [{ disciplinas }, plano, sess] = await Promise.all([
    carregarTrilhas(db, perfil),
    db.from('plano_estudos').select('data_prova,horas_semana,dias').eq('aluno_id', perfil.id).maybeSingle(),
    db.from('sessoes_estudo').select('minutos,feito_em').eq('aluno_id', perfil.id).gte('feito_em', desde),
  ]);
  const faltaMigracao = !!plano.error && /plano_estudos|42P01|schema cache/i.test(`${plano.error.code} ${plano.error.message}`);
  const ativo = !plano.error;
  const discs = disciplinas.map(d => ({ nome: d.nome, peso: d.itens.filter(i => !i.concluido).length })).filter(d => d.peso > 0);
  const feitos: Record<string, number> = {};
  for (const s of (sess.data ?? []) as any[]) {
    const dia = new Date(s.feito_em).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
    feitos[dia] = (feitos[dia] ?? 0) + s.minutos;
  }
  const p: any = plano.data;
  return (
    <>
      <Cab titulo="Plano de estudos" sub="Seus próximos 7 dias, montados pelas horas que você tem e pelo que falta nas trilhas." />
      {!ativo && <div className="card"><p>{faltaMigracao ? 'O plano de estudos ainda não foi ativado. Peça para a equipe rodar as migrações 0024 e 0025.' : 'Não foi possível carregar seu plano agora. Tente de novo em instantes.'}</p></div>}
      <Plano ativo={ativo} hoje={hoje} discs={discs} feitos={feitos}
        inicial={p ? { dataProva: p.data_prova ?? '', horas: p.horas_semana, dias: p.dias } : null} />
    </>
  );
}
