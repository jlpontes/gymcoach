# gymcoach — o Coach do GymApp

Uma API pequena que lê o texto dos seus treinos (o mesmo que o GymApp copia em "Analisar com Claude")
e devolve uma análise curta: o que subir, manter ou reduzir em cada exercício, e alertas.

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

1. O app manda `{ "contexto": "texto dos treinos" }` com o cabeçalho `Authorization: Bearer <token>`.
2. O Worker confere: token certo, site permitido (só `https://jlpontes.github.io`), tamanho
   (até 20 mil caracteres) e o limite de **20 análises por dia** (dia de Brasília; só contam as que deram certo).
3. Monta a conversa com o **prompt de sistema** (`prompt/sistema.md`) e a **base de conhecimento**
   (`conhecimento/*.md`) e pergunta ao modelo.
4. Confere a resposta: formato exato, só exercícios que existem no texto, nenhuma frase propondo
   rebaixar recorde e, se o app mandou os **fatos calculados**, só as ações que o app permite em cada
   exercício. Se vier errada, pede de novo uma vez; se a IA insistir numa ação proibida, o código troca
   pela ação do app e explica no motivo. Exercício esquecido entra com a decisão do app.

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
| Corpo inválido | 400 | `entrada_invalida` |
| Passou de 20 análises no dia | 429 (com `Retry-After`) | `limite_diario` |
| O modelo falhou ou respondeu fora do formato | 502 | `falha_do_modelo` |
| A cota grátis de IA acabou (volta em até 24 horas: a Cloudflare conta as últimas 24 h) | 503 (com `Retry-After: 3600`) | `cota_da_ia` |

Uma análise que falha (502 ou 503) não conta no limite de 20 por dia.

## O que tem em cada pasta

| Caminho | O que é |
|---|---|
| `src/` | O código do Worker (`app.ts` atende os pedidos, `coach.ts` conversa com o modelo, `validacao.ts` confere entrada e saída, `fatos.ts` lê os fatos calculados pelo app) |
| `prompt/sistema.md` | As instruções do Coach, em português |
| `conhecimento/` | Base de conhecimento com estudos citados: regras do dono, progressão dupla, RIR, volume semanal, cluster, myo-reps, superséries, volta de pausa, dor e lesão, testosterona e recuperação. Cada análise leva só os arquivos que interessam aos treinos (`src/montar.ts`) |
| `test/` | Testes automáticos (com um modelo simulado, sem gastar nada) |
| `avaliacao/` | Avaliação com o modelo de verdade: 13 casos fictícios, o que um bom treinador concluiria e a nota de cada modelo (`RESULTADO.md`). Os casos são gerados pelo próprio app (`avaliacao/gerador/`) |

## Comandos

Precisa do Node 24 ou mais novo.

```bash
npm ci              # instala exatamente o que está no package-lock
npm test            # testes (modelo simulado)
npm run tipos       # checagem de tipos
npm run lint        # oxlint
npm run avaliar     # roda os 13 casos no modelo de verdade e dá a nota (gasta neurônios)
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

- Workers AI cobra em "neurônios"; o plano gratuito dá 10 mil por dia. Uma análise com o gpt-oss-120b
  gasta ~312 neurônios (≈ US$ 0,0034), então o limite de 20 por dia cabe no gratuito
  (detalhes em `avaliacao/RESULTADO.md`).
- O texto dos treinos não é gravado: não há banco de dados, e os registros (logs) guardam só erros e
  números. Os modelos usados têm "retenção zero" na Cloudflare.
- O texto dos treinos não tem nome, e-mail ou outro dado pessoal.
