# Teste de carga do Avança ENEM

Serve para descobrir **antes do lançamento** se o site aguenta uma turma (ou a escola toda) entrando ao mesmo tempo.
Existem dois testes. O primeiro eu já rodei; o segundo é você quem roda.

## 1) Teste do banco de dados (já feito)
Pasta `supabase/testes`, comando `./carga.sh`. Cria 400 alunos, 24 professores e milhares de registros num banco local e dispara
consultas simultâneas, com as regras de segurança ligadas, como cada perfil (aluno, professor, gestão).
Resultado do primeiro teste (50 acessos simultâneos, máquina de 2 núcleos, parecida com o plano gratuito):

| Cenário | Antes | Depois da migração 0026 |
|---|---|---|
| Aluno abrindo a tela inicial | 34 por segundo, 1,5 s de espera | **292 por segundo, 0,17 s** |
| Professor abrindo o painel | 9 por segundo, 5,3 s | **263 por segundo, 0,19 s** |
| Gestão abrindo o painel | 4,7 por segundo, 10,5 s | **141 por segundo, 0,36 s** |
| Turma inteira fazendo prova (responder 20 questões e entregar) | — | 358 por segundo com 90 alunos ao mesmo tempo |

O problema estava nas regras de segurança, que refaziam a mesma checagem a cada linha. A migração **0026** corrige isso sem mudar
quem pode ver o quê (os 166 testes de segurança continuam passando).

## 2) Teste do site de verdade (você roda)
Este teste abre as páginas do site com login, como alunos de verdade, e mede quanto tempo cada página demora.
**Só faz leituras: não cria, não altera e não apaga nada.**

### Antes de começar
- Rode **fora do horário de aula** e avise a equipe. O site pode ficar lento para quem estiver usando.
- Use **contas de teste**, nunca contas de alunos reais.
- Precisa do **Node 18 ou mais novo** (`node --version`). Não precisa instalar nada.

### Passo 1: criar contas de teste
1. Em *Gestão → Cadastros → Importar alunos por planilha*, importe uma planilha com colunas `nome, email, matricula, turma`,
   com a turma **TESTE-CARGA** e uns 50 a 100 alunos (ex.: `teste001@exemplo.com` até `teste100@exemplo.com`).
   Os e-mails não precisam existir de verdade.
2. A importação mostra a **senha provisória** de cada um. Monte o arquivo `contas.csv` (veja `contas.exemplo.csv`), uma linha por conta: `email,senha`.
3. Como a senha provisória exige troca no primeiro acesso, **entre uma vez com cada conta de teste e troque a senha**, ou use uma senha igual
   para todas ao redefinir (em *Cadastros → Redefinir senha*). Se a conta ainda tiver senha provisória, o site pede para trocá-la e o teste fica sem sentido.
4. Confirme que as contas estão **ativas** (aprovadas).

### Passo 2: liberar o limite de logins (só por algumas horas)
O Supabase limita logins por IP (padrão: 30 a cada 5 minutos). Com 100 contas, o teste levaria mais de 15 minutos só para entrar.
Em *Supabase → Authentication → Rate Limits*, suba temporariamente **Sign in and sign ups** (por exemplo, para 500) e **volte ao valor original no fim**.
Sem isso o script espera e tenta de novo sozinho, só que devagar. As sessões ficam guardadas em `sessoes-carga.json`, então o segundo teste não precisa logar de novo.
**Apague `sessoes-carga.json` e `contas.csv` ao terminar** (têm senhas e tokens).

### Passo 3: rodar
Primeiro um teste pequeno, para ver se está tudo certo (sem `--confirmo` ele só mostra o plano e sai):

```
node carga-site.mjs --usuarios contas.csv --site https://www.avancaenem.com.br --supabase https://SEUPROJETO.supabase.co --chave SUA_CHAVE_ANON --alunos 10 --duracao 60 --subida 10 --confirmo
```

Depois suba aos poucos: 30, 60 e 100 alunos. A *chave anon* é a pública (Supabase → Project Settings → API); **nunca** use a `service_role`.
Outros perfis: `--perfil professor` ou `--perfil gestao` (use uma conta de professor ou de gestão no `contas.csv`).

### Como ler o resultado
O relatório mostra, por página, quantos pedidos foram feitos, quantos deram certo e o tempo (p50 = metade dos acessos; **p95** = 95% dos acessos
foram mais rápidos que isso; é o número que importa).

- p95 até **1 s**: ótimo. De **1 a 3 s**: tolerável. Acima de **3 s**: os alunos vão desistir.
- Mais de **2% de erros**: o sistema não aguenta essa carga.
- Aviso de "mandados de volta para /entrar": o site não aceitou a sessão. Confira a URL do Supabase, a chave e se as contas estão ativas.

### Quando terminar
1. Apague os arquivos `contas.csv` e `sessoes-carga.json`.
2. Em *Gestão*, exclua a turma e os alunos de teste.
3. Volte o limite de logins do Supabase ao valor original.
4. Me mande o relatório. Se houver página lenta, eu investigo e corrijo.

### O que esperar do plano gratuito
A Vercel e o Supabase gratuitos servem bem uma escola de algumas centenas de alunos, mas têm teto de uso (execuções, banda, conexões).
Se o relatório mostrar lentidão ou erros por volta de 100 a 200 alunos simultâneos, o caminho é o plano pago do Supabase
(cerca de US$ 25 por mês), que dá mais memória e processamento ao banco.

`mock-servidor.mjs` é só um servidor de mentira que usei para testar o próprio script. Pode ignorar.
