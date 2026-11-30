// Monta o plano de estudos dos próximos 7 dias. Função pura (sem banco), para ser fácil de testar.
export type Disc = { nome: string; peso: number };
export type Bloco = { materia: string; minutos: number; tipo: 'estudo' | 'revisao' };
export type Dia = { data: string; diaSemana: number; blocos: Bloco[]; minutos: number };

const somar = (iso: string, d: number) => { const t = new Date(iso + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + d); return t.toISOString().slice(0, 10); };
export const diaDaSemana = (iso: string) => new Date(iso + 'T12:00:00Z').getUTCDay();   // 0 = domingo
export const diasAte = (alvo: string, hoje: string) => Math.round((Date.parse(alvo + 'T12:00:00Z') - Date.parse(hoje + 'T12:00:00Z')) / 86400000);

export function montarSemana(o: { horasSemana: number; dias: number[]; discs: Disc[]; hoje: string }): Dia[] {
  const dias = [...new Set(o.dias.filter(d => Number.isInteger(d) && d >= 0 && d <= 6))];
  const semana: Dia[] = Array.from({ length: 7 }, (_, i) => { const data = somar(o.hoje, i); return { data, diaSemana: diaDaSemana(data), blocos: [], minutos: 0 }; });
  const estudo = semana.filter(d => dias.includes(d.diaSemana));
  const horas = Math.min(40, Math.max(1, Math.round(o.horasSemana)));
  if (!estudo.length) return semana;
  const porDia = Math.min(480, Math.max(20, Math.round(horas * 60 / estudo.length / 5) * 5));   // no máximo 8h num dia
  const discs = o.discs.length ? o.discs : [{ nome: 'Estudo livre', peso: 1 }];
  const peso = discs.map(d => Math.max(1, d.peso));
  const soma = peso.reduce((a, b) => a + b, 0);
  const credito = discs.map(() => 0); let anterior = -1;
  const proxima = () => {                       // distribuição proporcional e espalhada; nunca repete a matéria do bloco anterior
    credito.forEach((_, i) => { credito[i] += peso[i]; });
    let melhor = -1;
    credito.forEach((c, i) => { if ((i !== anterior || discs.length === 1) && (melhor < 0 || c > credito[melhor])) melhor = i; });
    credito[melhor] -= soma; anterior = melhor; return discs[melhor].nome;
  };
  estudo.forEach((d, idx) => {
    const n = Math.max(1, Math.round(porDia / 35)), tam = Math.max(10, Math.round(porDia / n / 5) * 5);
    for (let b = 0; b < n; b++) d.blocos.push({ materia: proxima(), minutos: tam, tipo: 'estudo' });
    if (idx === estudo.length - 1) d.blocos.push({ materia: 'Caderno de erros e flashcards', minutos: 15, tipo: 'revisao' });
    d.minutos = d.blocos.reduce((s, x) => s + x.minutos, 0);
  });
  return semana;
}
