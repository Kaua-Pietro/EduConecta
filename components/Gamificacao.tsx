import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { Pb } from '@/components/ui';
import { Celebracao, Chama, ContaAte } from '@/components/Animados';
import { mensagemDoDia, diaBrasilia, horaBrasilia, missoesDoDia, nivelDe, type Missao, type Mvp, type Resumo } from '@/lib/gamificacao';

export function ListaMissoes({ titulo, missoes }: { titulo: string; missoes: Missao[] }) {
  return (
    <div>
      <h3 className="gm-t">{titulo}</h3>
      <ul className="gm-lista">
        {missoes.map(m => {
          const feito = m.atual >= m.meta;
          return (
            <li key={m.id} className={feito ? 'feito' : ''}>
              <span className="gm-ck" aria-hidden="true">{feito ? <Icon n="check" s={13} /> : null}</span>
              <span className="gm-tx">{m.texto}{m.meta > 1 && <small> {m.atual}/{m.meta}</small>}</span>
              <span className="sr">{feito ? 'Concluída' : 'Pendente'}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function CartaoMvp({ mvp }: { mvp: Mvp }) {
  return (
    <div className="gm-mvp">
      <span className="gm-trofeu" aria-hidden="true"><Icon n="flag" s={18} /></span>
      <div>
        <small>MVP da semana passada</small>
        {mvp
          ? <b>{mvp.eu ? 'Você! 🎉' : mvp.nome}<span> · {mvp.xp} XP em {mvp.dias} {mvp.dias > 1 ? 'dias' : 'dia'}</span></b>
          : <b>Ainda sem MVP<span> · o título sai toda segunda-feira</span></b>}
      </div>
    </div>
  );
}

// Cartão da jornada (XP, nível e missões) na tela inicial do aluno.
export function CartaoJornada({ resumo, mvp, nome, aluno }: { resumo: Resumo; mvp: Mvp; nome: string; aluno: string }) {
  const nv = nivelDe(resumo.total);
  const fala = mensagemDoDia(resumo, horaBrasilia(), nome, mvp);
  const missoes = missoesDoDia(resumo);
  const feitas = missoes.filter(m => m.atual >= m.meta).length;
  return (
    <section className="card gm-card" aria-label="Sua jornada">
      <Celebracao chave={aluno} nivel={nv.nivel} titulo={nv.titulo} feitas={feitas} total={missoes.length} dia={diaBrasilia()} />
      <div className="gm-topo">
        <div className="gm-fala">
          <p className="gm-balao">{fala.texto}</p>
          <div className="row" style={{ gap: 6 }}>
            <span className="pill wip">Nível {nv.nivel} · {nv.titulo}</span>
            <span className={`pill ${resumo.sequencia > 0 ? 'warn' : ''}`}><Chama ativa={resumo.hoje > 0} />{resumo.sequencia} {resumo.sequencia === 1 ? 'dia' : 'dias'} seguidos</span>
          </div>
        </div>
      </div>
      <div className="gm-xp">
        <div className="row sb"><small><ContaAte valor={resumo.total} /> XP</small><small>{nv.falta} para o nível {nv.nivel + 1}</small></div>
        <Pb p={nv.pct} />
      </div>
      <div className="gm-rodape">
        <span className="sub">Missões de hoje: {feitas} de {missoes.length}</span>
        <Link href="/aluno/jornada" className="btn sm">Minha jornada <Icon n="right" s={14} /></Link>
      </div>
    </section>
  );
}
