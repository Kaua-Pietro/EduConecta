// Preferências de acessibilidade guardadas no aparelho (tamanho da letra e alto contraste).
export type Fonte = 'n' | 'g' | 'm';
export const ROTULO_FONTE: Record<Fonte, string> = { n: 'Letra normal', g: 'Letra grande', m: 'Letra maior' };

export function lerFonte(): Fonte {
  const v = document.documentElement.dataset.fonte;
  return v === 'g' || v === 'm' ? v : 'n';
}
export function definirFonte(f: Fonte) {
  const r = document.documentElement;
  if (f === 'n') delete r.dataset.fonte; else r.dataset.fonte = f;
  try { localStorage.setItem('fonte', f); } catch { /* sem armazenamento */ }
}
export const lerContraste = () => document.documentElement.dataset.contraste === 'alto';
export function definirContraste(ligado: boolean) {
  const r = document.documentElement;
  if (ligado) r.dataset.contraste = 'alto'; else delete r.dataset.contraste;
  try { localStorage.setItem('contraste', ligado ? 'alto' : 'normal'); } catch { /* sem armazenamento */ }
}
