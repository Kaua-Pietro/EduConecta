'use client';
import { Form, type Estado } from '@/components/Form';

export function Importar({ action }: { action: (prev: Estado, fd: FormData) => Promise<Estado> }) {
  return (
    <details className="card">
      <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Importar várias questões por planilha (CSV)</summary>
      <p className="sub" style={{ margin: '8px 0' }}>
        Baixe o modelo, preencha no Excel ou Google Planilhas e salve como CSV. Colunas: disciplina, enunciado, A a E, correta (letra), comentário e competência (opcional).
        Se qualquer linha tiver erro, nada é importado e o aviso diz qual linha corrigir.
      </p>
      <p><a className="btn sm" href="/api/modelo-questoes">Baixar modelo (CSV)</a></p>
      <Form action={action} botao="Importar questões">
        <div className="field full"><label htmlFor="csvq">Arquivo CSV</label><input id="csvq" name="arquivo" type="file" accept=".csv,text/csv" className="inp" required /></div>
      </Form>
    </details>
  );
}
