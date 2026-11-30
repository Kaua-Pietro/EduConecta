'use client';
import { useState } from 'react';
import { Form } from '@/components/Form';
import { definirTempoExtra, excluirPessoa, moverAluno, promoverTurma } from '@/lib/acoes/equipe';

type T = { id: string; nome: string };

// Mudar um aluno de turma exige escolher outra turma e confirmar, para evitar toque sem querer.
export function MoverAluno({ id, nome, turmaId, turmas }: { id: string; nome: string; turmaId: string | null; turmas: T[] }) {
  const [novo, setNovo] = useState(turmaId ?? '');
  const nomeDe = (t: string) => turmas.find(x => x.id === t)?.nome ?? 'sem turma';
  return (
    <Form action={moverAluno} className="rowd-f" botao="Confirmar mudança" pri={false} desabilitado={novo === (turmaId ?? '')}
      confirmar={() => `Mover ${nome} de ${nomeDe(turmaId ?? '')} para ${nomeDe(novo)}?`}>
      <input type="hidden" name="id" value={id} />
      <div className="field"><label htmlFor={`mv${id}`}>Mudar de turma</label>
        <select id={`mv${id}`} name="turma_id" className="inp" value={novo} onChange={e => setNovo(e.target.value)}>
          <option value="">Sem turma</option>{turmas.map(t => <option key={t.id} value={t.id}>{t.nome}</option>)}
        </select></div>
    </Form>
  );
}

// Exclusão só sai com justificativa; ela fica registrada no histórico de exclusões.
const EXEMPLO = { aluno: 'Ex.: aluno transferido para outra escola', professor: 'Ex.: professor desligado da escola', gestao: 'Ex.: pessoa saiu da gestão da escola' };
export function ExcluirPessoa({ id, nome, papel }: { id: string; nome: string; papel: 'aluno' | 'professor' | 'gestao' }) {
  return (
    <Form action={excluirPessoa} className="rowd-f" botao="Excluir definitivamente" pri={false} perigo
      confirmar={() => `Excluir ${nome} de forma definitiva? O histórico dessa pessoa (progresso, redações, dúvidas) será apagado e não dá para desfazer.`}>
      <input type="hidden" name="id" value={id} />
      <div className="field"><label htmlFor={`ex${id}`}>Justifique a exclusão (obrigatório)</label>
        <textarea id={`ex${id}`} name="motivo" className="inp" required minLength={5} maxLength={500} placeholder={EXEMPLO[papel]} /></div>
    </Form>
  );
}

// Tempo extra nos simulados: adaptação para alunos com necessidade específica (laudo, por exemplo).
export function TempoExtra({ id, nome, pct }: { id: string; nome: string; pct: number }) {
  const [novo, setNovo] = useState(String(pct));
  return (
    <Form action={definirTempoExtra} className="rowd-f" botao="Salvar tempo extra" pri={false} desabilitado={Number(novo) === pct}
      confirmar={() => Number(novo) ? `Dar ${novo}% de tempo extra nos simulados para ${nome}?` : `Remover o tempo extra de ${nome}?`}>
      <input type="hidden" name="id" value={id} />
      <div className="field"><label htmlFor={`te${id}`}>Tempo extra nos simulados</label>
        <select id={`te${id}`} name="pct" className="inp" value={novo} onChange={e => setNovo(e.target.value)}>
          {[0, 25, 50, 75, 100].map(v => <option key={v} value={v}>{v === 0 ? 'Sem tempo extra' : `+${v}%`}</option>)}
        </select></div>
    </Form>
  );
}

// Virada de ano letivo: leva a turma inteira para a série seguinte, ou para "sem turma" quando concluiu.
export function PromoverTurma({ turmas, contagens }: { turmas: T[]; contagens: Record<string, number> }) {
  const [origem, setOrigem] = useState(''); const [destino, setDestino] = useState('');
  const nome = (id: string) => turmas.find(x => x.id === id)?.nome ?? '';
  const n = origem ? contagens[origem] ?? 0 : 0;
  return (
    <Form action={promoverTurma} botao="Mover a turma inteira" pri={false} perigo desabilitado={!origem || origem === destino || n === 0}
      confirmar={() => `Mover os ${n} aluno(s) de ${nome(origem)} para ${destino ? nome(destino) : 'sem turma'}? Eles passam a ver o conteúdo da nova turma. O progresso de cada aluno é mantido.`}>
      <div className="field"><label htmlFor="pv-o">Turma de origem</label>
        <select id="pv-o" name="origem" className="inp" required value={origem} onChange={e => setOrigem(e.target.value)}>
          <option value="" disabled>Escolha</option>{turmas.map(t => <option key={t.id} value={t.id}>{t.nome} ({contagens[t.id] ?? 0} alunos)</option>)}
        </select></div>
      <div className="field"><label htmlFor="pv-d">Mover para</label>
        <select id="pv-d" name="destino" className="inp" value={destino} onChange={e => setDestino(e.target.value)}>
          <option value="">Sem turma (concluíram)</option>{turmas.filter(t => t.id !== origem).map(t => <option key={t.id} value={t.id}>{t.nome}</option>)}
        </select></div>
    </Form>
  );
}
