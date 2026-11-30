import Link from 'next/link';
import { exigirPerfil } from '@/lib/sessao';
import { Cab } from '@/components/Painel';
import { CadernoErros, type ErroQ } from './CadernoErros';

export const dynamic = 'force-dynamic';

// Caderno de erros: as questões que o aluno errou (ou deixou em branco) nos simulados e treinos.
// Vale o resultado mais recente de cada questão: se acertou depois, ela sai do caderno.
export default async function Erros() {
  const { perfil, db } = await exigirPerfil('aluno');
  const { data: tent } = await db.from('tentativas').select('id,treino,finalizada_em,simulados(titulo)')
    .eq('aluno_id', perfil.id).not('finalizada_em', 'is', null).order('finalizada_em', { ascending: false }).limit(12);
  const tentativas = (tent ?? []) as any[];
  const gabs = await Promise.all(tentativas.map(t => db.rpc('gabarito_da_tentativa', { p_tentativa: t.id })));
  const visto = new Set<string>(); const itens: ErroQ[] = [];
  tentativas.forEach((t, ti) => {
    ((gabs[ti].data ?? []) as any[]).forEach(q => {
      if (visto.has(q.questao_id)) return;
      visto.add(q.questao_id);
      if (q.marcada === q.correta) return;           // acertou na tentativa mais recente: já aprendeu
      itens.push({
        id: q.questao_id, enunciado: q.enunciado, alternativas: q.alternativas as string[], correta: q.correta, minha: q.marcada,
        comentario: q.comentario, imagem: q.imagem_url, comentarioImagem: q.comentario_imagem_url, competencia: q.competencia ?? 'Geral',
        origem: `${t.simulados?.titulo ?? 'Simulado'}${t.treino ? ' (treino)' : ''}`,
      });
    });
  });
  const mostrados = itens.slice(0, 60);
  return (
    <>
      <Cab titulo="Caderno de erros" sub="Revise e refaça as questões que você errou nos simulados."
        info={[['Para revisar', itens.length], ['Competências', new Set(itens.map(i => i.competencia)).size]]} />
      {tentativas.length === 0
        ? <div className="card"><div className="empty">Você ainda não fez nenhum simulado. Quando fizer, as questões erradas aparecem aqui.</div><Link className="btn pri" href="/aluno/simulados" style={{ marginTop: 12 }}>Ir para os simulados</Link></div>
        : <CadernoErros alunoId={perfil.id} itens={mostrados} total={itens.length} />}
    </>
  );
}
