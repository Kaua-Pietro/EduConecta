import { montarSemana, diasAte } from '../../lib/plano';
let f = 0; const t = (n: string, ok: boolean) => { console.log((ok ? 'ok     ' : 'FALHA  ') + n); if (!ok) f++; };
const discs = [{ nome: 'História', peso: 6 }, { nome: 'Geografia', peso: 3 }, { nome: 'Filosofia', peso: 1 }];
const s = montarSemana({ horasSemana: 10, dias: [1, 2, 3, 4, 5], discs, hoje: '2026-11-30' });   // segunda
const est = s.filter(d => d.blocos.length);
t('7 dias, 5 com estudo', s.length === 7 && est.length === 5);
const tot = est.reduce((a, d) => a + d.blocos.filter(b => b.tipo === 'estudo').reduce((x, b) => x + b.minutos, 0), 0);
t('total de estudo perto de 10h (±10%)', Math.abs(tot - 600) <= 60);
const cont: Record<string, number> = {}; est.forEach(d => d.blocos.filter(b => b.tipo === 'estudo').forEach(b => cont[b.materia] = (cont[b.materia] ?? 0) + b.minutos));
t('mais pendências = mais tempo', cont['História'] > cont['Geografia'] && cont['Geografia'] >= (cont['Filosofia'] ?? 0));
let rep = false, prev = ''; est.forEach(d => d.blocos.filter(b => b.tipo === 'estudo').forEach(b => { if (b.materia === prev) rep = true; prev = b.materia; }));
t('nunca repete a mesma matéria em sequência', !rep);
t('revisão só no último dia', est.filter(d => d.blocos.some(b => b.tipo === 'revisao')).length === 1 && est[4].blocos.at(-1)!.tipo === 'revisao');
t('sem dias marcados = sem blocos', montarSemana({ horasSemana: 5, dias: [], discs, hoje: '2026-11-30' }).every(d => !d.blocos.length));
t('sem disciplinas = estudo livre', montarSemana({ horasSemana: 5, dias: [1], discs: [], hoje: '2026-11-30' }).some(d => d.blocos[0]?.materia === 'Estudo livre'));
t('entrada absurda não quebra', montarSemana({ horasSemana: 9999, dias: [9, -1, 2.5, 3], discs, hoje: '2026-11-30' }).some(d => d.blocos.length));
t('um dia só nunca passa de 8h de estudo', montarSemana({ horasSemana: 40, dias: [1], discs, hoje: '2026-11-30' }).every(d => d.minutos <= 480 + 30));
t('diasAte', diasAte('2026-12-10', '2026-11-30') === 10);
process.exit(f ? 1 : 0);
