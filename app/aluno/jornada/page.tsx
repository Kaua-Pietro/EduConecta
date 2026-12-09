import { exigirPerfil } from '@/lib/sessao';
import { Cab } from '@/components/Painel';
import { Celebracao, Chama, ContaAte } from '@/components/Animados';
import { Pb } from '@/components/ui';
import { CartaoMvp, ListaMissoes } from '@/components/Gamificacao';
import { CONQUISTAS, carregarGamificacao, mensagemDoDia, diaBrasilia, horaBrasilia, missoesDaSemana, missoesDoDia, nivelDe } from '@/lib/gamificacao';
import { primeiroNome } from '@/components/ui';

export const dynamic = 'force-dynamic';

const COMO_GANHAR: [string, string][] = [
  ['Concluir uma aula ou apostila', '20 XP'],
  ['Entregar um simulado oficial', '50 a 100 XP (conforme a nota)'],
  ['Fazer um treino', '25 XP'],
  ['Enviar uma redação', '60 XP'],
  ['Bloco de foco', '1 XP a cada 3 min (até 30)'],
  ['Revisar um flashcard', '2 XP (até 25 cartões por dia)'],
];

export default async function Jornada() {
  const { perfil, db } = await exigirPerfil('aluno');
  const { resumo, mvp } = await carregarGamificacao(db);
  if (!resumo) {
    return (
      <>
        <Cab titulo="Minha jornada" sub="Pontos, sequência e conquistas." />
        <div className="card"><p className="sub">A jornada ainda não foi ativada no banco de dados (migração 0022).</p></div>
      </>
    );
  }
  const nv = nivelDe(resumo.total);
  const fala = mensagemDoDia(resumo, horaBrasilia(), primeiroNome(perfil.nome), mvp);
  const feitasHoje = missoesDoDia(resumo).filter(m => m.atual >= m.meta).length;
  const ganhas = CONQUISTAS.filter(c => c.ok(resumo)).length;
  return (
    <>
      <Celebracao chave={perfil.id} nivel={nv.nivel} titulo={nv.titulo} feitas={feitasHoje} total={missoesDoDia(resumo).length} dia={diaBrasilia()} />
      <Cab titulo="Minha jornada" sub="Estude, ganhe XP e suba de nível." />
      <section className="card">
        <div className="gm-hero">
          <div style={{ flex: 1, minWidth: 220 }} className="stack">
            <p className="gm-balao" style={{ marginLeft: 8 }}>{fala.texto}</p>
            <div>
              <div className="row sb"><b>Nível {nv.nivel} · {nv.titulo}</b><small className="sub">{nv.falta} XP para o nível {nv.nivel + 1}</small></div>
              <Pb p={nv.pct} />
            </div>
          </div>
        </div>
        <div className="gm-stats" style={{ marginTop: 16 }}>
          <div><small>XP total</small><b><ContaAte valor={resumo.total} /></b></div>
          <div><small>XP da semana</small><b><ContaAte valor={resumo.semana} /></b></div>
          <div><small>Sequência</small><b><Chama ativa={resumo.hoje > 0} />{resumo.sequencia} {resumo.sequencia === 1 ? 'dia' : 'dias'}</b></div>
          <div><small>Melhor sequência</small><b>{resumo.melhor_sequencia} {resumo.melhor_sequencia === 1 ? 'dia' : 'dias'}</b></div>
        </div>
      </section>

      <div className="cols">
        <div className="stack">
          <section className="card">
            <h2 className="h2" style={{ marginBottom: 12 }}>Conquistas <span className="sub" style={{ fontWeight: 400 }}>· {ganhas} de {CONQUISTAS.length}</span></h2>
            <div className="gm-grade">
              {CONQUISTAS.map(c => {
                const ok = c.ok(resumo); const p = c.prog?.(resumo);
                return (
                  <div key={c.id} className={`gm-selo${ok ? ' ganho' : ''}`}>
                    <b>{c.nome}</b><small>{c.desc}</small>
                    <small>{ok ? 'Conquistada' : p ? `${p[0]} de ${p[1]}` : 'Bloqueada'}</small>
                  </div>
                );
              })}
            </div>
          </section>
          <section className="card">
            <h2 className="h2" style={{ marginBottom: 6 }}>Como ganhar XP</h2>
            <table className="gm-tab"><tbody>{COMO_GANHAR.map(([a, b]) => <tr key={a}><td>{a}</td><td>{b}</td></tr>)}</tbody></table>
            <p className="sub" style={{ marginTop: 10, fontSize: 13 }}>Cada atividade vale XP uma única vez. A sequência conta os dias em que você ganhou algum XP.</p>
          </section>
        </div>
        <div className="stack">
          <section className="card stack">
            <ListaMissoes titulo="Missões de hoje" missoes={missoesDoDia(resumo)} />
            <ListaMissoes titulo="Missões da semana" missoes={missoesDaSemana(resumo)} />
          </section>
          <CartaoMvp mvp={mvp} />
        </div>
      </div>
    </>
  );
}
