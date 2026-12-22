# gymcoach — o Coach do GymApp

Uma API pequena que lê o texto dos seus treinos (o mesmo que o GymApp copia em "Analisar com Claude")
e devolve uma análise curta: o que subir, manter ou reduzir em cada exercício, e alertas.
Desde a 0.5 do app, também analisa **um exercício** ao longo do tempo, **a semana ou o mês** (comparando
com o anterior) e **o corpo** (peso, medidas e gordura estimada; fotos nunca).

- Roda na **Cloudflare** (Workers), de graça dentro do limite do plano gratuito.
- Usa um **modelo de IA aberto** do Workers AI (hoje `@cf/openai/gpt-oss-120b`; dá para trocar).
- O Coach segue as regras de progressão do dono do GymApp e **nunca rebaixa recorde**.
- Só **aconselha**: quem decide a carga é você, no dia. O GymApp não muda nada sozinho.
- Código aberto, licença **Apache-2.0** (arquivo `LICENSE`).

## Como funciona

```
GymApp (iPhone)  ──POST /v1/analise──▶  Worker gymcoach  ──▶  Workers AI (modelo aberto)
   texto dos treinos + token                confere token, tamanho e limite do dia
                     ◀── JSON: resumo, exercícios (subir/manter/reduzir), alertas ──
```

1. O app manda `{ "contexto": "texto dos treinos", "tipo": "treino" }` com o cabeçalho
   `Authorization: Bearer <token>`. Sem `tipo`, é a análise de treino (o app 0.4.2 não manda o campo).
2. O Worker confere: token certo, site permitido (só `https://jlpontes.github.io`), tamanho
   (até 20 mil caracteres) e o limite de **20 análises por dia** (dia de Brasília; só contam as que deram certo).
3. Monta a conversa com o **prompt do tipo de análise** (`prompt/`) e a parte da **base de conhecimento**
   (`conhecimento/*.md`) que interessa a esse texto, e pergunta ao modelo.
4. Confere a resposta: formato exato, só exercícios que existem no texto, nenhuma frase propondo
   rebaixar recorde e, se o app mandou os **fatos calculados**, só as ações que o app permite em cada
   exercício. Se vier errada, pede de novo uma vez; se a IA insistir numa ação proibida, o código troca
   pela ação do app e explica no motivo. Exercício esquecido entra com a decisão do app.

### Tipos de análise

| `tipo` | O que analisa | `exercicios` na resposta |
|---|---|---|
| sem `tipo` ou `"treino"` | Um treino (a de sempre; prompt igual, byte a byte, ao de antes) | Todos os exercícios do treino |
| `"exercicio"` | Um exercício ao longo do tempo: tendência do 1RM, o que trava, o que falta para subir | Exatamente 1 |
| `"periodo"` | A semana ou o mês, comparado com o anterior | De 0 a 5 destaques |
| `"corpo"` | Peso (médias de 7 dias e ritmo), medidas, cintura/altura e gordura estimada | Sempre vazia |

O formato do texto de cada tipo (as linhas que o app manda) está em **`docs/CONTRATO-TIPOS.md`**. O limite de
20 análises por dia vale para a soma de todos os tipos.

### Fatos calculados pelo app

O GymApp manda, antes dos treinos, uma seção `# Fatos calculados pelo app` com as contas que ele já faz:
pausa, frequência, séries por semana por músculo, check-in do dia, lesões, peso e, por exercício, a
decisão do motor de carga e as ações permitidas (ex.: `permitido: manter, reduzir` quando há dor).
A IA explica e aconselha em cima disso; quem decide o que é permitido é o código.

### Resposta

```json
{
  "resumo": "Bom treino: supino no topo da faixa nas 3 séries.",
  "exercicios": [
    { "nome": "Supino Inclinado com Halteres", "acao": "subir", "motivo": "3×8 com RIR 1: suba 2 kg por halter." },
    { "nome": "Puxada Alta Pronada", "acao": "manter", "motivo": "Faltam 1 e 2 repetições nas duas últimas séries." }
  ],
  "alertas": []
}
```

### Erros

Todo erro vem como `{ "erro": "mensagem em português", "codigo": "..." }`:

| Situação | Status | `codigo` |
|---|---|---|
| Sem token ou token errado | 401 | `nao_autorizado` |
| Chamado de outro site | 403 | `origem_nao_permitida` |
| Texto grande demais | 413 | `entrada_grande` |
| Corpo inválido, `tipo` desconhecido ou texto fora do formato do tipo | 400 | `entrada_invalida` |
| Passou de 20 análises no dia | 429 (com `Retry-After`) | `limite_diario` |
| O modelo falhou ou respondeu fora do formato | 502 | `falha_do_modelo` |
| A cota grátis de IA acabou (volta em até 24 horas: a Cloudflare conta as últimas 24 h) | 503 (com `Retry-After: 3600`) | `cota_da_ia` |

Uma análise que falha (502 ou 503) não conta no limite de 20 por dia.

## Aviso de fim do descanso (`/v1/timer`)

Com o iPhone bloqueado ou outro app na frente, o GymApp fica congelado e não consegue bipar. Para isso o
mesmo Worker manda uma **notificação** na hora em que o descanso acaba ("Descanso acabou"), entregue pelo
serviço de notificações da Apple. Ela toca o som padrão do iPhone sem parar a música. Precisa de internet.

```
GymApp ──PUT /v1/timer (inscrição + fim do descanso)──▶ Worker ──▶ Durable Object TimerAviso (alarme)
                                                    na hora do fim: push cifrado ──▶ Apple ──▶ iPhone
```

Mesma proteção do Coach (token `Bearer` e CORS só para `https://jlpontes.github.io`). Não usa a IA e não
conta no limite de 20 análises. Toda resposta é rápida: o app chama sem esperar ("dispara e esquece").

| Pedido | Corpo | Resposta (200) |
|---|---|---|
| `GET /v1/timer/chave` | — | `{ "chavePublica": "B…" }` (a `applicationServerKey` para o app se inscrever) |
| `PUT /v1/timer` (agendar e reagendar) | `{ "inscricao": PushSubscription.toJSON(), "fimEm": 1797912337521, "seq"?: n }` | `{ "estado": "agendado", "fimEm": … }` ou `{ "estado": "ignorado" }` |
| `DELETE /v1/timer` (cancelar) | vazio, ou `{ "fimEm"?: …, "seq"?: n }` | `{ "estado": "cancelado" }` ou `{ "estado": "ignorado" }` |
| `DELETE /v1/timer/inscricao` (aviso desligado) | — | `{ "estado": "apagado" }` |

- `fimEm` é o horário do fim em milissegundos (`Date.now()` do iPhone): no futuro e até 30 minutos à frente.
  Um `PUT` novo substitui o anterior (−15/+15). No `DELETE`, com `fimEm` só cancela se o descanso marcado for
  esse (um "Pular" atrasado não apaga o descanso seguinte). `seq` (opcional, crescente, ex.: `Date.now()` do
  pedido): pedido com `seq` menor que o último atendido chegou atrasado e é ignorado.
- A inscrição só é aceita de serviços de push conhecidos (Apple; Google, Mozilla e Microsoft para testes no
  computador): o Worker nunca chama um endereço qualquer.
- Erros: os mesmos do Coach (`401 nao_autorizado`, `403 origem_nao_permitida`, `400 entrada_invalida`,
  `413 entrada_grande`, `415 tipo_nao_suportado`, `405 metodo_nao_permitido`, `404 nao_encontrado`).
- A notificação vai no formato **Declarative Web Push** (iOS 18.4+ mostra sem acordar o app) e o mesmo JSON
  serve ao evento `push` clássico do service worker:
  `{"web_push":8030,"notification":{"title":"Descanso acabou","navigate":"https://jlpontes.github.io/gymapp/","tag":"gymapp-timer","lang":"pt-BR","dir":"ltr","silent":false}}`.
  Vai cifrada (RFC 8291, a Apple não lê), com `TTL: 60` (aviso velho não chega) e `Urgency: high`.
- **O que o servidor guarda** (SQLite do Durable Object): a inscrição de push do iPhone (endereço na Apple e
  duas chaves públicas), o horário do fim do descanso atual e o número `seq` do último pedido. Nada de exercício,
  carga, repetição ou nome. A inscrição é apagada quando a Apple diz que ela não vale mais (404/410) ou quando o
  app desliga o aviso. As chaves VAPID (que assinam o push) são criadas e guardadas no próprio Durable Object:
  não há segredo novo para cadastrar.
- Se a Apple ou a rede falham na hora, a Cloudflare tenta de novo sozinha; passou de 60 s do fim, desiste.

## O que tem em cada pasta

| Caminho | O que é |
|---|---|
| `src/` | O código do Worker (`app.ts` atende os pedidos, `coach.ts` conversa com o modelo, `validacao.ts` confere entrada e saída, `fatos.ts` lê os fatos calculados pelo app; `timer.ts`, `aviso.ts` e `webpush.ts` fazem o aviso de fim do descanso) |
| `prompt/` | As instruções do Coach, em português: `sistema.md` (análise de treino) e, para os tipos novos, `comum.md` (regras de toda análise) + `exercicio.md`, `periodo.md` ou `corpo.md` |
| `conhecimento/` | Base de conhecimento com estudos citados: regras do dono, progressão dupla, RIR, volume semanal, cluster, myo-reps, superséries, volta de pausa, dor e lesão, testosterona e recuperação, composição corporal. Cada análise leva só os arquivos do tipo dela que interessam ao texto (`src/montar.ts`) |
| `docs/CONTRATO-TIPOS.md` | O combinado com o GymApp: o pedido, os tipos e as linhas do texto de cada tipo |
| `test/` | Testes automáticos (com um modelo simulado, sem gastar nada) |
| `avaliacao/` | Avaliação com o modelo de verdade: 21 casos fictícios (13 de treino, gerados pelo próprio app em `avaliacao/gerador/`, e 8 dos tipos novos, escritos à mão no formato do contrato), o que um bom treinador concluiria e a nota (`RESULTADO.md`) |

## Comandos

Precisa do Node 24 ou mais novo.

```bash
npm ci              # instala exatamente o que está no package-lock
npm test            # testes (modelo simulado)
npm run tipos       # checagem de tipos
npm run lint        # oxlint
npm run avaliar     # roda os casos no modelo de verdade e dá a nota (gasta neurônios: ver CLAUDE.md, regra 7)
npm run avaliar -- --tipo exercicio,periodo,corpo   # só os casos dos tipos novos
npm run avaliar -- --caso 14,15                     # só estes casos
npm run dev         # servidor local (precisa de .dev.vars; veja .dev.vars.example)
npm run deploy      # publica à mão (normalmente não precisa: o merge na main publica)
```

## Publicar

**Cada merge na `main` publica o Coach sozinho** (`.github/workflows/deploy.yml`), igual ao GymApp:

1. roda lint, tipos, testes e monta o pacote do Worker (`ci.yml`); se algo falhar, nada é publicado;
2. publica com `wrangler deploy`;
3. confere, sem gastar neurônios, que o Coach no ar recusa pedido sem token (401) e aceita o app (CORS);
4. se a conferência falhar, volta sozinho para a versão anterior.

Precisa de três segredos do repositório (Settings › Secrets and variables › Actions):
`CLOUDFLARE_API_TOKEN` (chave com permissão só para publicar Workers), `CLOUDFLARE_ACCOUNT_ID` e `COACH_URL`.
O endereço fica escondido no log, porque o repositório é público.

Configuração inicial, uma vez só:

1. `npx wrangler login` (abre o navegador para entrar na conta da Cloudflare).
2. Gere um token longo e cadastre como segredo: `npx wrangler secret put COACH_TOKEN`.
   O token **nunca** vai para um arquivo do repositório, e publicar não mexe nele.
3. A primeira publicação: `npm run deploy`. O endereço fica `https://gymcoach.<sua-conta>.workers.dev/v1/analise`.

## Trocar o modelo

Rode antes `npm run avaliar -- --modelos @cf/...` e só troque se a nota for 9 de 10 ou mais.
Depois mude `MODELO` em `wrangler.jsonc` e publique de novo. A lista de modelos está em https://developers.cloudflare.com/workers-ai/models/.

## Custos e privacidade

- Workers AI cobra em "neurônios"; o plano gratuito dá 10 mil nas últimas 24 horas. Uma análise de treino com
  o gpt-oss-120b gasta ~335 neurônios (≈ US$ 0,0037), então o limite de 20 por dia cabe no gratuito
  (detalhes em `avaliacao/RESULTADO.md`). Os tipos novos mandam menos texto: estimativa de ~210 (corpo),
  ~235–260 (exercício) e ~250–265 (semana/mês), ainda a medir.
- O texto dos treinos não é gravado: não há banco de dados, e os registros (logs) guardam só erros e
  números. Os modelos usados têm "retenção zero" na Cloudflare.
- O texto dos treinos não tem nome, e-mail ou outro dado pessoal. A análise do corpo leva peso, medidas,
  cintura/altura e gordura estimada (aprovado pelo dono em 21/12/2026), nunca fotos nem a altura em cm.
- O aviso de fim do descanso usa Durable Objects do plano gratuito (~100 pedidos por treino; o limite grátis é
  100 mil por dia) e guarda só a inscrição de push e o horário do fim do descanso (veja acima).
