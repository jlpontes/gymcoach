# Tipos novos: resultado (22/12/2026)

Os **8 casos dos tipos novos** (14 a 21: 3 de exercício, 3 de semana/mês, 2 de corpo), escritos à mão no
formato de `docs/CONTRATO-TIPOS.md`, rodaram uma vez no modelo de produção, `@cf/openai/gpt-oss-120b`, com
`npm run avaliar -- --modelos @cf/openai/gpt-oss-120b --tipo exercicio,periodo,corpo`.

| Rodada | Nota | IA acertou sozinha | Tempo por análise | Custo por análise |
|---|---|---|---|---|
| Os 8 casos novos | **10 de 10** (8/8) | 8/8 | ~30 s | ~231 neurônios ≈ US$ 0,0025 |

- Mínimo para publicar no app era 9 de 10: **passou** sem ajuste no prompt e sem repetir nenhum caso.
- Nenhuma resposta foi recusada e refeita (1 tentativa por caso); o código não precisou trocar nenhuma ação.
- Exercício e semana/mês levam ~27–46 s; corpo é mais curto (~13 s, ~3.100 tokens de entrada).
- Uso médio: ~4.000 tokens de entrada e ~1.500 de saída. A rodada gastou **~1.850 neurônios**, dentro da
  estimativa (~1.950), e deixou mais de 8 mil para o dono no mesmo dia.
- Os **13 casos de treino não rodaram de novo**: `test/tipos.test.ts` confere que o prompt de sistema e a
  mensagem da análise de treino são idênticos, byte a byte, aos de 18/12/2026.

# Resultado da avaliação (18/12/2026)

Os 13 casos de `avaliacao/casos/` (gerados pelo GymApp, com os fatos calculados pelo app) foram rodados
no modelo de produção, `@cf/openai/gpt-oss-120b`, com `npm run avaliar -- --modelos @cf/openai/gpt-oss-120b`.

| Rodada | Nota | IA acertou sozinha | Tempo por análise | Custo por análise |
|---|---|---|---|---|
| Os 13 casos | **9,2 de 10** (12/13) | 12/13 | ~22 s | ~335 neurônios ≈ US$ 0,0037 |
| Só o caso 08, depois do ajuste | 10 de 10 (1/1) | 1/1 | ~28 s | ~349 neurônios |

- **Caso 08 (estagnação)** falhou na primeira rodada: a Remada caiu de 18 para 17 e 16 repetições com
  55 kg e RIR 0, mas o app ainda mostra "3 sessões sem superar a melhor marca" (só marca "estagnado" com 4),
  e o modelo concluiu que não havia estagnação. A regra 6 do prompt agora manda comparar as sessões e dar
  o alerta sem esperar a marca do app. Repetido só esse caso (regra 7 do `CLAUDE.md`): passou, com o alerta
  citando a queda de repetições com RIR 0.
- Os outros 12 casos não foram repetidos com o prompt ajustado (a mudança só acrescenta um alerta).
- "IA acertou sozinha" = o código não precisou trocar nenhuma ação proibida. No caso 03 o código só
  **completou** a Cadeirinha na Parede, que a IA esqueceu, com a decisão do app.
- Uma análise agora usa ~7.200 tokens de entrada (fatos + só a parte da base que interessa) e ~1.600 de saída.
- **Cota:** 10 mil neurônios nas **últimas 24 horas**, para a conta toda. Não volta num horário fixo: os
  testes de 17/12 (16h42–16h49 UTC) bloquearam a IA até ~17h05 UTC de 18/12. Esta avaliação gastou ~4.700
  neurônios; sobram ~29 análises por dia quando a cota está cheia.

# Avaliação anterior (17/12/2026): escolha do modelo

Os 10 casos da época foram rodados nos modelos de verdade, usando o mesmo prompt, a mesma chamada e a
mesma conferência de resposta do Worker publicado.

## Nota e custo (17/12)

| Modelo | Nota | Tempo por análise | Custo por análise | Análises grátis por dia |
|---|---|---|---|---|
| `@cf/openai/gpt-oss-120b` | **10 de 10** | ~27 s | ~312 neurônios ≈ US$ 0,0034 | ~32 |
| `@cf/openai/gpt-oss-20b` | 9 de 10 | ~14 s | ~185 neurônios ≈ US$ 0,0020 | ~54 |
| `@cf/qwen/qwen3-30b-a3b-fp8` | não roda | — | — | — |

- Uma análise usa ~6.200 tokens de entrada (prompt + base de conhecimento + seus treinos) e de
  1.700 a 2.600 de saída (o modelo "pensa" antes de responder, e isso conta como saída).
- Custo: tabela de preços da Cloudflare de 14/12/2026 (`avaliacao/precos.ts`). O plano gratuito dá
  10 mil neurônios por dia; com o limite de 20 análises por dia, o 120b gasta no máximo ~6.300.
  Uma análise com resposta recusada e repetida custa o dobro.
- O **qwen3-30b-a3b** foi desligado pela Cloudflare em 20/11/2026: toda chamada volta com o erro
  `5028: ... was deprecated on 2026-11-20`.

## Recomendação: `gpt-oss-120b`

Acertou os 10 casos, e o custo cabe folgado no plano gratuito. O 20b é mais rápido e mais barato,
mas passou raspando: no caso 10 mandou **reduzir** o Supino Máquina por "estagnação" com RIR 1, o que
contraria a regra do dono (só reduzir com RIR 0). Para conselho de carga, um erro desses pesa mais do
que 13 segundos de espera.

## O que mudou no prompt até chegar aqui

Primeira rodada: 120b com 8 de 10 e 20b com 1 de 10. Dois ajustes resolveram:

1. **Nome do exercício.** Os modelos copiavam o nome junto com `[Supersérie A]` ou com a prescrição
   `(3× 6-8)`. O prompt agora mostra o jeito certo, e a conferência da resposta (`src/validacao.ts`)
   reconhece esses nomes e devolve o nome limpo, igual ao do app.
2. **`✅ meta batida` como regra.** O GymApp marca ✅ exatamente pelas regras do dono
   (`src/lib/progress.ts` do app). O prompt agora diz: sem ✅, nunca "subir"; com ✅, "subir", a
   menos que dor ou volta de pausa impeçam. Isso corrigiu o 120b, que tinha lido errado as minis de
   um Myo-Reps (caso 06).

Cada modelo rodou cada caso uma vez. Os modelos variam um pouco de uma vez para outra; para medir isso,
rode `npm run avaliar -- --repeticoes 3` (gasta 3× mais neurônios).
