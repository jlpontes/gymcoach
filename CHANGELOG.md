# Histórico de versões

## [Não lançado]

- Primeira versão do Coach: `POST /v1/analise` recebe o texto dos treinos do GymApp e devolve
  resumo, ação por exercício (subir / manter / reduzir) e alertas.
- Acesso só com token (`Authorization: Bearer`), CORS só para `https://jlpontes.github.io`,
  20 análises por dia e texto de até 20 mil caracteres.
- Prompt de sistema em português e base de conhecimento (regras do dono, progressão dupla, RIR, volume
  semanal, cluster sets, myo-reps, superséries, volta de pausa, testosterona).
- Resposta conferida: formato exato, só exercícios que existem no texto e nenhuma frase que rebaixe recorde.
