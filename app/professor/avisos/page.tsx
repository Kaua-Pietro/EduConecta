import { exigirPerfil } from '@/lib/sessao';
import { turmasVisiveis } from '@/lib/escopo';
import { Cab } from '@/components/Painel';
import { Acao, Form } from '@/components/Form';
import { apagarAviso, criarAviso } from '@/lib/acoes/equipe';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function Avisos() {
  const { perfil, db } = await exigirPerfil();
  if (perfil.papel === 'aluno') redirect('/aluno');
  const { data: turmasV } = await turmasVisiveis(db, perfil);
  const turmas = turmasV ?? [];
  const gestao = perfil.papel === 'gestao';
  const { data: lista, error } = await db.from('avisos').select('id,titulo,texto,turma_id,criado_por,created_at,turmas(nome),profiles!avisos_criado_por_fkey(nome)').order('created_at', { ascending: false }).limit(30);
  const sem = !!error;
  return (
    <>
      <Cab titulo="Mural de avisos" sub="Recados que aparecem na tela inicial dos alunos." />
      {sem && <div className="card"><p className="sub">O mural ainda não foi ativado no banco de dados. Peça para rodar a migração 0020.</p></div>}
      <div className="split">
        <div className="card">
          <h2 className="h2">Novo aviso</h2>
          <Form action={criarAviso} botao="Publicar aviso" desabilitado={sem}>
            <div className="field full"><label htmlFor="at">Título</label><input id="at" name="titulo" className="inp" maxLength={120} required /></div>
            <div className="field full"><label htmlFor="ax">Texto</label><textarea id="ax" name="texto" className="inp" maxLength={1500} required /></div>
            <div className="field full"><label htmlFor="atu">Para quem</label>
              <select id="atu" name="turma" className="inp" required={!gestao} defaultValue={gestao ? '' : turmas[0]?.id ?? ''}>
                {gestao && <option value="">Escola toda</option>}
                {turmas.map(t => <option key={t.id} value={t.id}>{t.nome}</option>)}
              </select>
            </div>
          </Form>
        </div>
        <div className="card">
          <h2 className="h2" style={{ marginBottom: 6 }}>Publicados</h2>
          <div className="list">
            {(lista ?? []).length ? (lista as any[]).map(a => (
              <div key={a.id} className="li" style={{ alignItems: 'flex-start' }}>
                <div className="tx">
                  <b>{a.titulo}</b>
                  <small>{a.turmas?.nome ?? 'Escola toda'} · {a.profiles?.nome ?? '—'} · {new Date(a.created_at).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</small>
                  <p className="sub" style={{ marginTop: 4, whiteSpace: 'pre-wrap' }}>{a.texto}</p>
                </div>
                {(gestao || a.criado_por === perfil.id) && <Acao action={apagarAviso.bind(null, a.id)} confirmar="Apagar este aviso? Os alunos deixam de vê-lo.">Apagar</Acao>}
              </div>
            )) : <div className="empty">Nenhum aviso publicado.</div>}
          </div>
        </div>
      </div>
    </>
  );
}
