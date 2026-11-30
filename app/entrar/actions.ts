'use server';
import { after } from 'next/server';
import { headers } from 'next/headers';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { senhaFraca } from '@/lib/senha';
import { supabaseServer } from '@/lib/supabase/server';
import { enviarEmail, esc } from '@/lib/emails';
import { emailsPorPapel } from '@/lib/destinatarios';

import { VERSAO_TERMOS } from '@/lib/instituicao';

type Dados = { nome: string; turma: string; email: string; senha: string; aceite: boolean; captcha?: string };

// Freios contra cadastros em massa (a escola inteira pode se cadastrar junta, então os limites são folgados):
// por endereço de rede (guardado na memória do servidor) e no total por hora (conta os pendentes no banco).
const porRede = new Map<string, number[]>();
async function muitosCadastros(): Promise<boolean> {
  const h = await headers();
  const rede = (h.get('x-forwarded-for') ?? h.get('x-real-ip') ?? 'desconhecida').split(',')[0].trim();
  const agora = Date.now(); const recentes = (porRede.get(rede) ?? []).filter(t => agora - t < 10 * 60000);
  if (recentes.length >= 40) return true;
  recentes.push(agora); porRede.set(rede, recentes);
  if (porRede.size > 5000) porRede.clear();
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const { count } = await supabaseAdmin().from('profiles').select('id', { count: 'exact', head: true }).eq('status', 'pendente').gte('created_at', new Date(agora - 3600000).toISOString());
      if ((count ?? 0) >= 200) return true;
    } catch { /* sem o freio global, só o por rede vale */ }
  }
  return false;
}

export async function cadastrarAluno(d: Dados): Promise<{ ok: true } | { erro: string }> {
  const nome = d.nome.trim(), email = d.email.trim();
  if (d.aceite !== true) return { erro: 'Para criar a conta, aceite os termos de uso e a política de privacidade.' };
  if (nome.length < 3 || nome.length > 120 || !/^\S+@\S+\.\S+$/.test(email) || email.length > 200 || d.senha.length < 8 || d.senha.length > 200 || !d.turma) {
    return { erro: 'Confira os dados informados.' };
  }
  const fraca = senhaFraca(d.senha, nome, email); if (fraca) return { erro: fraca };
  if (await muitosCadastros()) return { erro: 'Estamos recebendo muitos cadastros agora. Tente de novo em alguns minutos.' };

  const db = await supabaseServer();
  const { error } = await db.auth.signUp({
    email,
    password: d.senha,
    options: { captchaToken: d.captcha || undefined, data: { nome, turma_id: d.turma, aceite_termos_em: new Date().toISOString(), versao_termos: VERSAO_TERMOS } },
  });
  if (error) {
    if (/captcha/i.test(error.message)) return { erro: 'Confirme que você não é um robô (caixa acima do botão) e tente de novo.' };
    return { erro: error.message.includes('registered') ? 'Este e-mail já tem cadastro.' : 'Não foi possível criar a conta. Confira os dados.' };
  }

  // E-mails saem depois de responder, para o aluno não esperar o envio.
  after(async () => {
    // e-mail para o aluno
    await enviarEmail({
      to: email,
      subject: 'Cadastro recebido - Avança ENEM',
      html: `<p>Olá, ${esc(nome)}!</p><p>Recebemos seu cadastro. Assim que a gestão autorizar seu acesso, você será avisado por e-mail.</p>`,
    });

    // e-mail para a gestão
    const lista = await emailsPorPapel('gestao');
    if (lista.length) {
      await enviarEmail({
        to: lista,
        subject: 'Novo aluno aguardando autorização',
        html: `<p><b>${esc(nome)}</b> (${esc(email)}) se cadastrou e aguarda sua autorização.</p>`,
      });
    }
  });
  return { ok: true };
}