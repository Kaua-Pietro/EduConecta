import { exigirPerfil } from '@/lib/sessao';
import { Cab } from '@/components/Painel';

export const dynamic = 'force-dynamic';

// Registro de atividades sensíveis (senhas redefinidas, exclusões, importações, exportações...). Só a gestão vê.
export default async function Auditoria() {
  const { db } = await exigirPerfil('gestao');
  const { data, error } = await db.from('auditoria').select('id,ator_nome,acao,alvo,detalhe,created_at').order('created_at', { ascending: false }).limit(150);
  return (
    <>
      <Cab titulo="Registro de atividades" sub="Quem fez o quê nas ações sensíveis da gestão. Ninguém consegue editar ou apagar este histórico pelo site." />
      {error
        ? <div className="card"><p className="sub">O registro ainda não foi ativado no banco de dados (migração 0023).</p></div>
        : (
          <div className="card">
            <div className="list">
              {(data ?? []).length ? (data as any[]).map(a => (
                <div key={a.id} className="li" style={{ alignItems: 'flex-start' }}>
                  <div className="tx">
                    <b>{a.acao}{a.alvo ? ` · ${a.alvo}` : ''}</b>
                    <small>{a.ator_nome ?? 'Conta removida'} · {new Date(a.created_at).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}{a.detalhe ? ` · ${a.detalhe}` : ''}</small>
                  </div>
                </div>
              )) : <div className="empty">Nenhuma atividade registrada ainda.</div>}
            </div>
          </div>
        )}
    </>
  );
}
