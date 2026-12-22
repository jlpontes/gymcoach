# Histórico de versões

## [Não lançado]

- **Aviso de fim do descanso com o app fechado** (`/v1/timer`): o GymApp diz ao Coach quando o descanso
  acaba e, nessa hora, o Coach manda a notificação "Descanso acabou" pelo serviço de notificações da Apple,
  mesmo com o iPhone bloqueado ou outro app na frente. Toca o som padrão sem parar a música; precisa de
  internet. Dá para agendar, mudar (−15/+15) e cancelar. O servidor guarda só a inscrição de push e o horário
  do fim do descanso; nada do treino. Não usa a IA nem o limite de 20 análises. (O app ganha o botão numa
  versão seguinte.)

- **Três análises novas** (aprovadas pelo dono em 21/12/2026), pedidas pelo campo `tipo`:
  - `exercicio`: um exercício ao longo do tempo (tendência do 1RM, o que trava, o que falta para subir);
    a resposta traz exatamente esse exercício, com uma ação que o app permite.
  - `periodo`: a semana ou o mês, comparado com o anterior; até 5 destaques que pedem ação.
  - `corpo`: peso (médias de 7 dias e ritmo), medidas, cintura/altura e gordura estimada; sem lista de
    exercícios. Fotos nunca.
- Sem `tipo`, tudo continua como antes: o app 0.4.2 recebe a mesma análise de treino, com o prompt igual
  byte a byte (um teste confere), por isso os 13 casos de treino não precisam ser rodados de novo.
- O limite de 20 análises por dia continua um só, somando todos os tipos.
- Conhecimento novo: composição corporal (ritmo de ganho e de perda, cintura/altura, fórmula da Marinha dos
  EUA e FFMI, com estudos citados). Só entra na análise do corpo.
- Formato do texto de cada tipo novo documentado em `docs/CONTRATO-TIPOS.md`, para o app implementar.
- Avaliação: 8 casos novos (3 de exercício, 3 de semana/mês, 2 de corpo), aguardando a primeira rodada no
  modelo de verdade; `npm run avaliar` aceita `--tipo` e várias listas em `--caso` (ex.: `--caso 14,15`).

- O Coach lê os **fatos calculados pelo app** (pausa, frequência, volume por músculo, check-in, lesões,
  peso e a decisão do motor de carga de cada exercício) e só escolhe as ações que o app permite. Se a IA
  insistir numa ação proibida, o código corrige e explica; exercício esquecido entra com a decisão do app.
- Base de conhecimento reescrita com estudos citados (volume, proximidade da falha, frequência, cluster,
  myo-reps, superséries, destreino, sono, dieta, proteína e testosterona) e um arquivo novo de dor e lesão.
- Cada análise leva só a parte da base que interessa aos treinos (economiza neurônios).
- Avaliação com 13 casos (novos: dor no check-in, lesão sem liberação, sono ruim), gerados pelo próprio app.
- Alerta de estagnação mais cedo: repetições caindo com a mesma carga e RIR 0 em sessões seguidas já geram
  alerta, sem esperar o app marcar "estagnado" (4 sessões).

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
