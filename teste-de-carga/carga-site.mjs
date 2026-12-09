#!/usr/bin/env node
// Teste de carga do SITE (páginas reais, com login). Só faz leituras (GET): não cria nem altera nada.
// Precisa do Node 18+ e de nenhuma instalação. Leia o LEIAME.md antes de rodar.
//
//   node carga-site.mjs --usuarios contas.csv --site https://www.avancaenem.com.br \
//        --supabase https://SEUPROJETO.supabase.co --chave SUA_ANON_KEY \
//        --alunos 50 --duracao 120 --subida 20 --confirmo
//
// contas.csv: uma conta por linha, "email,senha" (contas de TESTE, em uma turma de teste).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const arg = (n, pad) => { const i = process.argv.indexOf('--' + n); return i < 0 ? pad : (process.argv[i + 1]?.startsWith('--') || process.argv[i + 1] === undefined ? true : process.argv[i + 1]); };
const SITE = String(arg('site', process.env.SITE_URL || '')).replace(/\/$/, '');
const SB = String(arg('supabase', process.env.SUPABASE_URL || '')).replace(/\/$/, '');
const CHAVE = arg('chave', process.env.SUPABASE_ANON_KEY || '');
const ARQ = arg('usuarios', 'contas.csv');
const N = Number(arg('alunos', 20)), DURACAO = Number(arg('duracao', 60)), SUBIDA = Number(arg('subida', 10));
const PERFIL = arg('perfil', 'aluno');
const PENSAR = [Number(arg('pensar-min', 1)), Number(arg('pensar-max', 4))];
const CACHE = 'sessoes-carga.json';

const PAGINAS = {
  aluno: ['/aluno', '/aluno/trilhas', '/aluno/flashcards', '/aluno/jornada', '/aluno/plano', '/aluno/calendario', '/aluno/simulados', '/aluno/erros'],
  professor: ['/professor', '/professor/duvidas', '/professor/redacoes', '/professor/relatorio', '/professor/avisos'],
  gestao: ['/professor', '/gestao', '/gestao/cadastros', '/gestao/turmas'],
}[PERFIL] || [];

function falha(msg) { console.error('\n✖ ' + msg + '\n'); process.exit(1); }
if (!SITE || !SB || !CHAVE) falha('Faltam --site, --supabase e --chave (a chave "anon", a pública). Veja o LEIAME.md.');
if (!PAGINAS.length) falha('--perfil deve ser aluno, professor ou gestao.');
if (!existsSync(ARQ)) falha(`Arquivo de contas "${ARQ}" não encontrado. Veja o LEIAME.md.`);
const ref = new URL(SB).hostname.split('.')[0];
const contas = readFileSync(ARQ, 'utf8').split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#') && !/^email\s*,/i.test(l))
  .map(l => { const [email, ...r] = l.split(','); return { email: email.trim(), senha: r.join(',').trim() }; }).filter(c => c.email && c.senha);
if (contas.length < N) falha(`Você pediu ${N} usuários virtuais mas o arquivo só tem ${contas.length} contas.`);
if (!process.argv.includes('--confirmo')) {
  console.log(`\nVai simular ${N} ${PERFIL}s por ${DURACAO}s em ${SITE} (subida de ${SUBIDA}s).`);
  console.log('Só faz leituras, mas gasta o plano gratuito e pode deixar o site lento para quem estiver usando.');
  console.log('Use contas de TESTE e rode fora do horário de aula. Para confirmar, repita o comando com --confirmo.\n');
  process.exit(0);
}

const dormir = ms => new Promise(r => setTimeout(r, ms));
const b64url = s => Buffer.from(s, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

// Cookie de sessão no mesmo formato que o site (@supabase/ssr) usa: base64url do JSON, em pedaços de até 3180 caracteres.
export function cookieDaSessao(sessao) {
  const nome = `sb-${ref}-auth-token`, valor = 'base64-' + b64url(JSON.stringify(sessao));
  if (valor.length <= 3180) return `${nome}=${valor}`;
  const partes = []; for (let i = 0; i < valor.length; i += 3180) partes.push(valor.slice(i, i + 3180));
  return partes.map((p, i) => `${nome}.${i}=${p}`).join('; ');
}

async function entrar(c, tentativa = 1) {
  const r = await fetch(`${SB}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: CHAVE, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: c.email, password: c.senha }) });
  if (r.status === 429) {
    if (tentativa > 8) throw new Error('limite de logins do Supabase (429) — veja o LEIAME.md, seção "Limite de logins"');
    await dormir(Math.min(60000, 5000 * tentativa)); return entrar(c, tentativa + 1);
  }
  if (!r.ok) throw new Error(`login recusado (${r.status}) para ${c.email}`);
  return r.json();
}

async function sessoes() {
  let cache = {}; try { cache = JSON.parse(readFileSync(CACHE, 'utf8')); } catch { /* sem cache */ }
  const out = []; const agora = Date.now() / 1000;
  for (const c of contas.slice(0, N)) {
    const s = cache[c.email];
    if (s && s.expires_at - agora > DURACAO + SUBIDA + 300) { out.push({ ...c, sessao: s }); continue; }
    process.stdout.write(`  entrando ${out.length + 1}/${N}\r`);
    try { const nova = await entrar(c); cache[c.email] = nova; out.push({ ...c, sessao: nova }); writeFileSync(CACHE, JSON.stringify(cache)); }
    catch (e) { falha(e.message); }
    await dormir(300);
  }
  console.log(`  ${out.length} sessões prontas.            `);
  return out;
}

const medidas = {};   // pagina -> {ms: [], status: {}, erros: []}
let semSessao = 0;
function anotar(p, ms, status, erro) {
  const m = medidas[p] ??= { ms: [], status: {}, erros: [] };
  m.ms.push(ms); m.status[status] = (m.status[status] || 0) + 1; if (erro && m.erros.length < 3) m.erros.push(erro);
}
async function visitar(u, p) {
  const t = performance.now();
  try {
    const r = await fetch(SITE + p, { headers: { Cookie: cookieDaSessao(u.sessao), 'User-Agent': 'teste-de-carga-avanca' }, redirect: 'manual', signal: AbortSignal.timeout(30000) });
    await r.arrayBuffer();
    const loc = r.headers.get('location') || '';
    if (r.status >= 300 && r.status < 400 && /\/entrar/.test(loc)) { semSessao++; anotar(p, performance.now() - t, 'sem-sessão'); return; }
    anotar(p, performance.now() - t, r.status);
  } catch (e) { anotar(p, performance.now() - t, 'erro', e.name === 'TimeoutError' ? 'passou de 30 s' : String(e.message || e).slice(0, 80)); }
}

async function virtual(u, inicio, fim) {
  await dormir(inicio);
  let i = Math.floor(Math.random() * PAGINAS.length);
  while (Date.now() < fim) {
    await visitar(u, PAGINAS[i % PAGINAS.length]); i++;
    await dormir((PENSAR[0] + Math.random() * (PENSAR[1] - PENSAR[0])) * 1000);
  }
}

const pct = (a, q) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : 0; };
function relatorio(total) {
  let reqs = 0, ruins = 0; const linhas = [];
  for (const [p, m] of Object.entries(medidas)) {
    reqs += m.ms.length; const ok = (m.status[200] || 0); ruins += m.ms.length - ok;
    linhas.push([p, m.ms.length, ok, Math.round(pct(m.ms, .5)), Math.round(pct(m.ms, .95)), Math.round(pct(m.ms, .99)), Math.round(Math.max(...m.ms))]);
  }
  console.log('\n===== RESULTADO =====');
  console.log('página'.padEnd(26) + 'pedidos'.padStart(8) + 'ok'.padStart(6) + 'p50 ms'.padStart(9) + 'p95 ms'.padStart(9) + 'p99 ms'.padStart(9) + 'máx ms'.padStart(9));
  for (const l of linhas) console.log(String(l[0]).padEnd(26) + l.slice(1).map((x, i) => String(x).padStart([8, 6, 9, 9, 9, 9][i])).join(''));
  const todos = Object.values(medidas).flatMap(m => m.ms);
  console.log(`\nTotal: ${reqs} pedidos em ${total.toFixed(0)} s (${(reqs / total).toFixed(1)}/s). Com problema: ${ruins} (${(100 * ruins / Math.max(1, reqs)).toFixed(1)}%). p95 geral: ${Math.round(pct(todos, .95))} ms.`);
  if (semSessao) console.log(`\n⚠ ${semSessao} pedidos foram mandados de volta para /entrar: o site não aceitou a sessão. Confira --supabase, a chave e se as contas estão ATIVAS.`);
  for (const [p, m] of Object.entries(medidas)) if (m.erros.length) console.log(`  erros em ${p}: ${m.erros.join(' | ')}`);
  const p95 = pct(todos, .95), taxa = ruins / Math.max(1, reqs);
  console.log('\nLeitura rápida:');
  console.log(taxa > 0.02 ? '  ✖ Muitos erros: o sistema não está aguentando essa carga.' : p95 > 3000 ? '  ⚠ Funciona, mas lento (p95 acima de 3 s): os alunos vão notar.' : p95 > 1500 ? '  ⚠ Aceitável, mas perto do limite (p95 acima de 1,5 s).' : '  ✔ Bom: poucos erros e respostas rápidas.');
  console.log('  Referência: até ~1 s o aluno acha rápido; 1 a 3 s ainda é tolerável; mais que isso ele desiste.\n');
}

const contasOk = await sessoes();
console.log(`\nIniciando: ${N} usuários virtuais, ${DURACAO} s, subida de ${SUBIDA} s...`);
const t0 = Date.now(), fim = t0 + (DURACAO + SUBIDA) * 1000;
await Promise.all(contasOk.map((u, i) => virtual(u, (i / N) * SUBIDA * 1000, fim)));
relatorio((Date.now() - t0) / 1000);
