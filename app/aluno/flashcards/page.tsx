import { exigirPerfil } from '@/lib/sessao';
import { Cab } from '@/components/Painel';
import { Flashcards, type Cartao } from './Flashcards';

export const dynamic = 'force-dynamic';

export default async function FlashcardsPage() {
  const { perfil, db } = await exigirPerfil('aluno');
  // Tolerante: se a migração 0021 não foi rodada, a consulta falha e a tela avisa.
  const { data, error } = await db.from('flashcards').select('id,materia,frente,verso,caixa,proxima').eq('aluno_id', perfil.id).order('created_at', { ascending: false }).limit(300);
  const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  const cartoes = (data ?? []) as Cartao[];
  const devidos = cartoes.filter(c => c.proxima <= hoje).length;
  return (
    <>
      <Cab titulo="Flashcards" sub="Crie cartões com o que você precisa decorar. Os que você erra voltam mais cedo." info={[['Para revisar hoje', devidos], ['Meus cartões', cartoes.length]]} />
      {error ? <div className="card"><p className="sub">Os flashcards ainda não foram ativados no banco de dados (migração 0021).</p></div>
        : <Flashcards cartoes={cartoes} hoje={hoje} />}
    </>
  );
}
