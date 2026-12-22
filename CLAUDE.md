# gymcoach — instruções para sessões do Claude

API do **Coach** (Cloudflare Worker + Workers AI) chamada pelo GymApp (`jlpontes/gymapp`).
O dono (`jlpontes`) **não programa**: você toma as decisões técnicas, explica em **português simples**
e pede confirmação antes de qualquer coisa que não dê para desfazer.

## Regras invioláveis

1. **Commits só no nome dele**: `jlpontes <139810072+jlpontes@users.noreply.github.com>`.
   Sem `Co-Authored-By`, sem linhas de sessão, sem menção ao Claude na mensagem do commit.
   Configure antes do primeiro commit:
   `git config user.name jlpontes && git config user.email 139810072+jlpontes@users.noreply.github.com`
2. **Segredos nunca no repositório.** O `COACH_TOKEN` vive só como segredo do Worker
   (`npx wrangler secret put COACH_TOKEN`) e no app Senhas do dono. `.dev.vars` está no `.gitignore`.
   Nunca imprima o token em log, teste, commit ou PR.
3. **Cada merge na `main` publica o Coach** (`.github/workflows/deploy.yml`). **Pergunte antes de**: publicar à mão (`wrangler deploy`), trocar o modelo em produção, mudar o limite diário,
   a origem permitida ou o formato da resposta (o GymApp depende dele), apagar branches, reescrever
   histórico, adicionar serviço externo ou dependência com licença incompatível com Apache-2.0.
4. **Trabalhe em branch e abra PR** com base na `main` (PR em cima de outro PR some do caminho quando o de baixo entra).
   Ele aprova e faz o merge.
5. **O Coach só aconselha** e **nunca rebaixa recorde**. As regras de progressão vêm de
   `conhecimento/00-regras-do-dono.md` (cópia de `docs/DECISOES.md` do GymApp): não mude sem ele pedir.
6. **Antes de dizer que terminou**, rode e mostre: `npm test`, `npm run tipos` e `npm run lint`.
   Se mexeu no prompt, na base de conhecimento ou na conferência da resposta, rode também
   `npm run avaliar` e mostre a nota (mínimo 9 de 10). Atualize `avaliacao/RESULTADO.md`.
7. **A cota grátis de IA é da conta toda: 10 mil neurônios nas últimas 24 horas** (não volta num horário fixo;
   em 17/12/2026 os testes gastaram tudo e o Coach do dono ficou parado ~24 h). Cada análise gasta ~330.
   A avaliação gasta ~330 por caso: rode **um só modelo**, **no máximo uma avaliação completa a cada 24 h**,
   e para repetir depois de um ajuste, rode só os casos que falharam. Deixe sempre cota para o dono
   (pelo menos ~5 mil). Nunca compare vários modelos no mesmo dia sem ele concordar.

## Comandos

```bash
npm ci                 # instala
npm test               # vitest com modelo simulado
npm run tipos          # tsc -b (Worker e Node separados)
npm run lint           # oxlint
npm run cf-tipos       # regenera worker-configuration.d.ts depois de mudar wrangler.jsonc
npm run avaliar        # 21 casos no modelo de verdade (gasta ~210–335 neurônios por caso; ver regra 7; precisa de wrangler login)
npm run avaliar -- --tipo corpo        # só os casos de um tipo (ou --caso 14,15)
npm run dev            # wrangler dev (precisa de .dev.vars)
npx wrangler deploy --dry-run   # confere o pacote sem publicar
```

## Convenções

- TypeScript estrito, imports com extensão `.ts` (o Node roda os scripts sem compilar).
- Nomes de código, comentários, mensagens de erro e textos em **português**.
- `src/app.ts` não importa nada da Cloudflare (testável no Node); `src/index.ts` liga as peças.
- **Tipos de análise** (`tipo` no pedido: `treino`, `exercicio`, `periodo`, `corpo`; sem `tipo` = treino).
  O texto de cada tipo é contrato com o GymApp: `docs/CONTRATO-TIPOS.md`. Mudou? Mude o app, o prompt do
  tipo e os casos do tipo, e rode só esses casos (`--tipo`).
- Prompt da análise de treino em `prompt/sistema.md`; os tipos novos usam `prompt/comum.md` + `prompt/<tipo>.md`
  (`PROMPTS` em `src/sistema.ts`). **O prompt de treino é conferido byte a byte** (`test/tipos.test.ts`): se
  mudar de propósito, atualize as impressões digitais do teste e rode de novo os casos de treino.
- Conhecimento em `conhecimento/*.md`. Arquivo novo precisa ser importado em `src/sistema.ts` (um teste
  confere). Se ele só interessa a um assunto (ex.: cluster), registre a condição em `SO_QUANDO`
  (`src/montar.ts`) para economizar neurônios. A base de cada tipo novo é `BASE_DO_TIPO`; arquivo que só
  serve aos tipos novos vai em `EXCLUSIVOS_DOS_TIPOS_NOVOS`, senão ele muda o prompt de treino.
- A seção `# Fatos calculados pelo app` também é contrato com o GymApp: a linha de cada exercício
  (`- Nome | permitido: ... | app: ... | ...`) é escrita em `src/domain/coachFacts.ts` lá e lida em
  `src/fatos.ts` aqui. Mudou um lado? Mude o outro e regenere os casos (`avaliacao/gerador/`).
- Limites fixos em `src/config.ts` (origem, 20/dia para a soma de todos os tipos, 20 mil caracteres). O modelo é a variável `MODELO`
  do `wrangler.jsonc`.
- O formato da resposta (`resumo`, `exercicios[{nome, acao, motivo}]`, `alertas`) e os `codigo` de erro
  são contrato com o GymApp (`docs/COACH.md` lá). Mudou? Atualize os dois lados.
- **Aviso de fim do descanso** (`/v1/timer`, `src/timer.ts` → Durable Object `TimerAviso` em `src/index.ts`,
  lógica em `src/aviso.ts`, cifra e VAPID em `src/webpush.ts`, sem dependência): `GET /v1/timer/chave`,
  `PUT /v1/timer` `{inscricao, fimEm, seq?}`, `DELETE /v1/timer` `{fimEm?, seq?}`, `DELETE /v1/timer/inscricao`.
  Contrato com o GymApp (detalhes no README). **Guarda só** a inscrição de push, o `fimEm` do descanso atual,
  o `seq` do último pedido e as chaves VAPID (criadas no próprio objeto; nunca imprima a privada nem o
  endereço da inscrição em log). O texto do push é fixo ("Descanso acabou"): nunca ponha nome de exercício
  ou dado do treino nele. Serviço externo aprovado pelo dono em 21/12/2026: o push da Apple (e só os
  serviços de push da lista `SERVICOS_DE_PUSH`). A cifra tem teste com o vetor do RFC 8291: não mude sem ele passar.
- Registre mudanças visíveis em `CHANGELOG.md`.
