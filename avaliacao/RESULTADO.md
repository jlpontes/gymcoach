# Resultado da avaliação (17/12/2026)

Os 10 casos de `avaliacao/casos/` foram rodados nos modelos de verdade com `npm run avaliar`,
usando o mesmo prompt, a mesma chamada e a mesma conferência de resposta do Worker publicado.

## Nota e custo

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
