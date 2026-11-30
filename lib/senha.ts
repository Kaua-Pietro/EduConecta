// Barra senhas óbvias sem exigir regras chatas (letra maiúscula, símbolo...). Mínimo de 8 caracteres é conferido por quem chama.
const COMUNS = new Set([
  '12345678', '123456789', '1234567890', '123123123', '12341234', '87654321', '11111111', '00000000', '11223344', '12121212',
  'password', 'password1', 'qwertyui', 'qwerty123', 'qwertyuiop', 'abcd1234', 'abc12345', 'abcdefgh', 'asdfghjk', 'iloveyou',
  'senha123', 'senha1234', 'senhasenha', 'minhasenha', 'mudar123', 'trocar123', 'escola123', 'aluno123', 'aluno1234', 'professor',
  'brasil123', 'brasil2026', 'enem2025', 'enem2026', 'enem2027', 'avancaenem', 'avanca123', 'estudar123', 'futebol123', 'corinthians',
  'flamengo123', 'amoredeus', 'deusefiel', 'meuamor123',
]);

export function senhaFraca(senha: string, ...contexto: string[]): string | null {
  const s = senha.toLowerCase();
  const msg = 'Essa senha é fácil de adivinhar. Misture letras e números e evite sequências, seu nome e seu e-mail.';
  if (COMUNS.has(s)) return msg;
  if (/^(.)\1+$/.test(s)) return msg;                                   // aaaaaaaa
  if (/^\d+$/.test(s) && ('0123456789012'.includes(s) || '9876543210987'.includes(s))) return msg;   // 12345678, 98765432
  if (/^[a-z]+$/.test(s) && ('abcdefghijklmnopqrstuvwxyz'.includes(s) || 'zyxwvutsrqponmlkjihgfedcba'.includes(s))) return msg;
  for (const c of contexto) {
    // trechos do nome ou do e-mail (4+ letras) dentro da senha: "joao2026", "maria1234"
    for (const parte of c.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9]+/)) {
      if (parte.length >= 4 && s.normalize('NFD').replace(/[̀-ͯ]/g, '').includes(parte)) return msg;
    }
  }
  return null;
}
