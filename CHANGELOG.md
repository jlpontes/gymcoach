# Histórico de versões

## [Não lançado]

- Publicação automática: cada merge na `main` passa pelas checagens, publica na Cloudflare, confere que o
  Coach está no ar e volta para a versão anterior se algo der errado.
- O CI também monta o pacote do Worker (`wrangler deploy --dry-run`).

- Cota grátis de IA: o aviso não promete mais "volta às 21h". Medido em 17–18/12/2026, a Cloudflare conta as
  últimas 24 horas; agora diz "volta em até 24 horas" e `Retry-After: 3600` (tentar de novo em 1 hora).
- Quando a cota grátis de IA acaba, o Coach responde `503` com `codigo: "cota_da_ia"`, em vez do erro genérico.
- Análise que falha não conta no limite de 20 por dia.

- Primeira versão do Coach: `POST /v1/analise` recebe o texto dos treinos do GymApp e devolve
  resumo, ação por exercício (subir / manter / reduzir) e alertas.
- Acesso só com token (`Authorization: Bearer`), CORS só para `https://jlpontes.github.io`,
  20 análises por dia e texto de até 20 mil caracteres.
- Prompt de sistema em português e base de conhecimento (regras do dono, progressão dupla, RIR, volume
  semanal, cluster sets, myo-reps, superséries, volta de pausa, testosterona).
- Resposta conferida: formato exato, só exercícios que existem no texto e nenhuma frase que rebaixe recorde.
- O nome do exercício volta limpo, igual ao do app, mesmo que o modelo copie `[Supersérie A]` ou a prescrição.
- O prompt usa o `✅ meta batida` do app como regra para "subir".
- Avaliação: 10 casos fictícios e `npm run avaliar` (nota e custo por modelo). gpt-oss-120b: 10 de 10,
  ~US$ 0,0034 por análise (`avaliacao/RESULTADO.md`).
