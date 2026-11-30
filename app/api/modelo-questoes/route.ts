import { NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

// Modelo de planilha para importar questões (só equipe).
export async function GET() {
  const db = await supabaseServer();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return new NextResponse('Não autorizado', { status: 401 });
  const { data: p } = await db.from('profiles').select('papel,status').eq('id', user.id).single();
  if (!p || p.status !== 'ativo' || p.papel === 'aluno') return new NextResponse('Não autorizado', { status: 403 });
  const { data: disc } = await db.from('disciplinas').select('nome').order('ordem').limit(1);
  const nome = disc?.[0]?.nome ?? 'História';
  const csv = '﻿disciplina;enunciado;A;B;C;D;E;correta;comentario;competencia\r\n'
    + `${nome};"Qual é a capital do Brasil?";Rio de Janeiro;Brasília;São Paulo;Salvador;;B;"Brasília é a capital desde 1960.";Exemplo\r\n`;
  return new NextResponse(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="modelo-questoes.csv"', 'Cache-Control': 'no-store' } });
}
