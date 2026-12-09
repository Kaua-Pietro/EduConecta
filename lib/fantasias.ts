// Fantasias do Calu por disciplina. O nome da disciplina/matéria é comparado sem acento nem maiúscula.
export type Fantasia = 'geografia' | 'historia' | 'filosofia' | 'sociologia' | 'portugues' | 'ingles' | 'matematica' | 'fisica' | 'quimica' | 'biologia' | 'artes' | 'edfisica' | 'formatura';

export const FANTASIAS: Fantasia[] = ['geografia', 'historia', 'filosofia', 'sociologia', 'portugues', 'ingles', 'matematica', 'fisica', 'quimica', 'biologia', 'artes', 'edfisica', 'formatura'];
export const ROTULO_FANTASIA: Record<Fantasia, string> = {
  geografia: 'Geógrafo explorador', historia: 'Historiador', filosofia: 'Filósofo', sociologia: 'Pesquisador social', portugues: 'Escritor', ingles: 'Intérprete',
  matematica: 'Matemático', fisica: 'Cientista da física', quimica: 'Cientista de laboratório', biologia: 'Biólogo', artes: 'Artista', edfisica: 'Treinador', formatura: 'Formando',
};

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const REGRAS: [RegExp, Fantasia][] = [
  [/geograf/, 'geografia'], [/histor/, 'historia'], [/filosof/, 'filosofia'], [/sociolog|ciencias humanas|ciencias sociais|cidadania/, 'sociologia'],
  [/portugu|literat|redac|linguagens|gramatica|interpreta/, 'portugues'], [/ingl|espanh|lingua estrang|idioma/, 'ingles'],
  [/matem|geometr|algebra|estatist/, 'matematica'], [/fisic/, 'fisica'], [/quimic/, 'quimica'], [/biolog|natureza|ciencias/, 'biologia'],
  [/\bartes?\b|musica|teatro|desenho/, 'artes'], [/educacao fisica|ed\.? fisica|esporte/, 'edfisica'],
];
export function fantasiaDe(nome?: string | null): Fantasia | undefined {
  if (!nome) return undefined;
  const n = norm(nome);
  // "educação física" precisa ser testada antes de "física"
  if (/educacao fisica|ed\.? fisica/.test(n)) return 'edfisica';
  for (const [re, f] of REGRAS) if (re.test(n)) return f;
  return 'formatura';
}
