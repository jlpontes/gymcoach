# Contrato: os 4 tipos de análise do Coach

Combinado entre o GymApp e o Coach (`POST /v1/analise`) a partir da 0.5. Aprovado pelo dono em 21/12/2026:
três análises novas (exercício, semana/mês, corpo) e o envio de medidas e % de gordura estimada (fotos nunca).
O app monta o texto (`contexto`) **exatamente** neste formato; o Coach confere a resposta por tipo
(`src/validacao.ts`). Exemplos completos de cada tipo: casos 14 a 21 de `avaliacao/casos/`.

## Pedido

```json
{ "contexto": "texto montado pelo app", "tipo": "exercicio" }
```

| `tipo` | Análise | Onde o app oferece | `exercicios` na resposta |
|---|---|---|---|
| ausente ou `"treino"` | Um treino (a de sempre) | Resumo do treino, Histórico | Todos os exercícios do treino, na ordem do app |
| `"exercicio"` | Um exercício ao longo do tempo | Tela do exercício | **Exatamente 1**: o exercício pedido |
| `"periodo"` | Semana ou mês, comparado com o anterior | Relatórios de semana/mês | **De 0 a 5** destaques que pedem ação |
| `"corpo"` | Peso, medidas e gordura estimada | Progresso › Corpo | **Sempre vazia** `[]` |

- **Compatível:** sem `tipo` o pedido é a análise de treino, com o mesmo prompt de antes, byte a byte
  (teste em `test/tipos.test.ts`). O app 0.4.2 continua funcionando sem mudar nada.
- `tipo` desconhecido, ou texto que não tem a linha obrigatória do tipo (abaixo): `400 entrada_invalida`.
- Mesmos limites para todos os tipos: até 20 mil caracteres e **20 análises por dia no total** (um só
  contador para todos os tipos; análise que falha não conta).
- A resposta tem o mesmo formato de sempre: `{ resumo, exercicios: [{ nome, acao, motivo }], alertas }`.

## Regras do texto, para todos os tipos novos

- Números no jeito do app (`num()`): vírgula decimal, sem separador de milhar (`67,8`, `4200`). Datas `dd/mm`
  (com o ano quando ajudar), datas de sessão como no treino (`seg., 14 de dez.`).
- Linha 1: o pedido em português (texto fixo do tipo, abaixo). Depois uma linha em branco.
- Em seguida a seção **`# Fatos calculados pelo app`**, com a linha
  `Contas exatas do GymApp em dd/mm/aaaa. Use estes números, não recalcule.` e as linhas `- ...` do tipo.
- Linhas **opcionais** só aparecem quando há dado; nunca mande `- Recorde: nenhum` inventado.
- A linha de exercício com as ações permitidas é **a mesma** da análise de treino
  (`exerciseFact` de `src/domain/coachFacts.ts` no app; lida em `src/fatos.ts` aqui):
  `- Nome | permitido: ações | app: decisão do motor de carga | observações`.
- Linhas de pausa, volta de pausa, lesão e check-in usam as mesmas palavras do treino
  (`- Pausa...`, `- Volta de pausa: ...`, `- Lesão: ...`, `Dormi mal`, `Cansaço`, `Dor ou lesão`...): é por
  elas que o Coach escolhe a parte da base de conhecimento (`SO_QUANDO` em `src/montar.ts`).
- **Nunca** no texto: fotos, nome, e-mail, altura em cm (mande só a razão cintura/altura) ou qualquer
  dado que identifique o dono.

## `tipo: "exercicio"`

Obrigatório: a seção `# Histórico do exercício` e **exatamente uma** linha `permitido`.

```text
Sou praticante de musculação focado em hipertrofia (Cluster Sets, Superséries Antagonistas e Myo-Reps). Halteres: carga de 1 halter. RIR anotado só na série mais pesada. Analise a evolução deste exercício: o que está travando, o que falta para subir e o que fazer no próximo treino.

# Fatos calculados pelo app
Contas exatas do GymApp em 21/12/2026. Use estes números, não recalcule.
- Exercício: Remada Baixa Triângulo (3× 6-8) · método: tradicional · músculo: Costas · ficha: Treino C — Costas, Ombros e Braços · [Supersérie A] com Supino Máquina.
- Registros: 12 sessões desde 02/10/2026; abaixo, as últimas 12.
- Recorde: 55 kg × 7 em 23/10 (recorde nunca muda).
- 1RM estimado (Epley, melhor série da sessão): 66 kg em 18/12 (último treino); 67,8 kg em 20/11 (4 semanas antes); 63,3 kg em 02/10 (11 semanas antes).
- Sessões sem superar a melhor marca: 6 (estagnado).
- Sem pausa recente (14 dias ou mais).

## Próximo treino deste exercício (motor de carga do app)
Formato: nome | ações permitidas ao Coach | decisão do app | observações.
- Remada Baixa Triângulo | permitido: manter, reduzir | app: manter 55 kg (meta não batida da última vez) | recorde 55 kg × 7 (recorde nunca muda); 6 sessões sem superar a melhor marca; estagnado

# Histórico do exercício (mais recente primeiro)
- sex., 18 de dez. · 55kg×6, 55kg×5, 55kg×5 · RIR 0 · 1RM est. 66 kg · ▼
- sex., 11 de dez. · 55kg×6, 55kg×6, 55kg×5 · RIR 0 · 1RM est. 66 kg · ▼
```

| Linha | Obrigatória? | Conteúdo |
|---|---|---|
| `- Exercício:` | sim | nome (prescrição) · método (`tradicional`, `cluster`, `myo-reps`, `isometria`) · músculo principal · ficha atual; se estiver em supersérie, termina com `· [Supersérie A] com <outro>` |
| `- Registros:` | sim | sessões com o exercício, desde quando, e quantas vão no histórico (até 12) |
| `- Recorde:` | se houver | `carga kg × reps em dd/mm (recorde nunca muda)` |
| `- 1RM estimado (Epley, melhor série da sessão):` | se houver 1RM | o do último treino e o da sessão mais próxima de 4 e de 12 semanas antes, cada um com a data (omitir o que não existir). Isometria: não manda |
| `- Sessões sem superar a melhor marca:` | sim | número; `(estagnado)` a partir de 4; `0 (superou no último treino)` |
| Pausa / volta de pausa | sim | as mesmas linhas do treino (`- Sem pausa recente...`, `- Pausa: ...`, `- Volta de pausa: ...`) |
| `- Lesão:` | se houver | a mesma linha do treino, só para lesões ativas ou liberadas há menos de 6 semanas |
| `## Próximo treino deste exercício (motor de carga do app)` + `Formato:` + 1 linha `permitido` | sim | a linha `exerciseFact` deste exercício, igual à da análise de treino |
| `# Histórico do exercício (mais recente primeiro)` | sim | até 12 linhas, uma por sessão |

Linha do histórico: `- <data> · <séries> · RIR n · ✅ meta batida · 1RM est. X kg · <sinal> · <extras>`
- `<séries>` igual ao `sessionText` do treino (`20kg×8`, `20kg×6 (3/3 blocos)`, `ativ 10kg×15, 10kg×4`, `40s`);
  `não feito` se nenhuma série valeu.
- `RIR`, `✅ meta batida` e `1RM est.` só quando houver. `<sinal>`: `▲` melhorou, `=` igual, `▼` piorou
  (comparação do app com a sessão anterior: carga primeiro, depois repetições); na primeira sessão, sem sinal.
- `<extras>`, quando houver, nesta ordem: `volta de pausa (N dias parado)`, `etiquetas: ...`, `nota: ...`
  (a nota do exercício, sem quebra de linha).

Resposta: `exercicios` com 1 item, o exercício da linha `permitido`, com uma ação permitida. Se o modelo
esquecer, o Coach completa com a decisão do app; outros nomes são descartados.

## `tipo: "periodo"`

Obrigatório: a linha `- Período: semana ...` ou `- Período: mês ...`.

```text
Sou praticante de musculação focado em hipertrofia (Cluster Sets, Superséries Antagonistas e Myo-Reps). Halteres: carga de 1 halter. RIR anotado só na série mais pesada. Analise a minha semana de treino comparando com a anterior: o que melhorou, o que travou e o que ajustar.

# Fatos calculados pelo app
Contas exatas do GymApp em 21/12/2026. Use estes números, não recalcule.
- Período: semana de 14/12 a 20/12/2026; comparada com a semana de 07/12 a 13/12.
- Treinos: 3 (anterior: 3). Frequência: 3 de 3 planejados (100%; meta 3 por semana).
- Séries válidas: 52 (anterior: 52). Repetições: 431 (anterior: 409).
- Séries por semana, por músculo (principal = 1, secundário = 0,5; anterior entre parênteses): Peito 6 (6) · Costas 6 (6) · ...
- Recordes no período: 3 — Supino Inclinado com Halteres 24 kg × 8 (14/12); ...
- Melhor evolução: Rosca Direta Barra W (22 kg: 10, 10, 10, 10 contra 20 kg: 10, 10, 10, 10).
- Sem pausa no período.

## Exercícios do período (motor de carga do app)
Formato: nome | ações permitidas ao Coach | decisão do app | observações.
- Supino Inclinado com Halteres | permitido: subir, manter | app: subir para 26 kg (Bateu a meta da última vez) | recorde 24 kg × 8 (recorde nunca muda); superou a melhor marca no último treino
```

| Linha | Obrigatória? | Conteúdo |
|---|---|---|
| Linha 1 | sim | `... Analise a minha semana de treino comparando com a anterior: ...` ou `... Analise o meu mês de treino comparando com o anterior: ...` |
| `- Período:` | sim | `semana de dd/mm a dd/mm/aaaa; comparada com a semana de dd/mm a dd/mm.` ou `mês de <mês> de aaaa (01/mm a dd/mm); comparado com <mês> de aaaa (01/mm a dd/mm).` |
| `- Treinos:` | sim | treinos do período (anterior); frequência `feitos de planejados (pct%; meta N por semana)` (`consistency`), com `, com N dias de pausa` se houver |
| `- Séries válidas:` | sim | séries e repetições do período (anterior) — `buildReport` |
| `- Séries por semana, por músculo` | se houver | média por semana no período (no mês: total ÷ semanas do mês), anterior entre parênteses, só músculos com séries em um dos dois |
| `- Recordes no período:` | sim | `N — Nome carga kg × reps (dd/mm); ...` ou `nenhum.` |
| `- Melhor evolução:` | se houver | `Nome (detalhe do app)` — `Report.best` |
| `- Maior queda:` | se houver | `Nome (detalhe)`; se `afterBreak`: termina com `; depois de afastamento: queda esperada, não é regressão.` |
| `- Estagnados (4+ sessões sem superar a melhor marca):` | se houver | nomes, com o número de sessões entre parênteses |
| `- Voltando de afastamento (abaixo do recorde de antes da pausa):` | se houver | nomes |
| `- Pausa no período:` ou `- Sem pausa no período.` | sim | `N dias sem treinar (de dd/mm a dd/mm).` (uma linha por afastamento de 14+ dias que toca o período) |
| `- Volta de pausa:` | se houver | a mesma linha do treino |
| `- Check-ins no período:` | se houver | `N respondidos; Dormi mal 3 · Cansaço 2 · Dor ou lesão 1 (ombro); Body Battery médio 38` (rótulos do check-in, só os que apareceram, do mais frequente ao menos; sem nenhum item: `N respondidos; todos "Estou bem".`) |
| `- Lesão:` | se houver | a mesma linha do treino |
| `- Peso corporal (média de 7 dias):` | se houver | `X kg no fim do período (anterior: Y kg).` |
| `## Exercícios do período (motor de carga do app)` + `Formato:` + linhas `permitido` | sim | uma linha `exerciseFact` por exercício feito no período, na ordem das fichas; observações podem ganhar `; 1RM est. X → Y kg no período` |

Resposta: `exercicios` com 0 a 5 destaques (a ordem do modelo é a de importância), só nomes das linhas
`permitido` e só ações permitidas; os exercícios que o modelo não citar **não** são completados.

## `tipo: "corpo"`

Obrigatória: a linha `- Peso (média de 7 dias): ...` (o app só oferece a análise com 3+ pesagens em 4 semanas).

```text
Sou praticante de musculação focado em hipertrofia. Analise a evolução do meu corpo (peso, medidas e gordura estimada) e se ela combina com o meu treino.

# Fatos calculados pelo app
Contas exatas do GymApp em 21/12/2026. Use estes números, não recalcule.
- Objetivo: ganhar massa (faixa do app: +0,25 a +0,5% do peso por semana).
- Peso (média de 7 dias): 80,2 kg hoje; 79,3 kg há 4 semanas; 78,6 kg há 8 semanas; 77,8 kg há 12 semanas.
- Ritmo do peso: +0,23 kg/semana (+0,28%/semana) nas últimas 4 semanas; +0,2 kg/semana (+0,26%/semana) nas últimas 12 semanas.
- Pesagens: 19 nas últimas 4 semanas.
- Medidas (primeira → última nas últimas 12 semanas, em cm): cintura 84 → 84,5 (+0,5) · peito 102 → 104 (+2) · braço 37 → 38,2 (+1,2).
- Cintura/altura: 0,47 (NICE: abaixo de 0,5 saudável; 0,5 a 0,59 aumentado; 0,6 ou mais alto).
- Gordura estimada: ≈ 16% (fita, fórmula da Marinha dos EUA; faixa provável 13–20%; medida em 14/12). Anterior pelo mesmo método: ≈ 16% em 14/09.
- Massa magra estimada: ≈ 67 kg; FFMI normalizado ≈ 21,4.
- Treino nas mesmas 12 semanas: 35 de 36 treinos planejados (97%); 9 recordes; 1RM estimado subindo em 9 de 11 exercícios com 2+ sessões.
```

| Linha | Obrigatória? | Conteúdo |
|---|---|---|
| `- Objetivo:` | sim | `ganhar massa (faixa do app: +0,25 a +0,5% do peso por semana)`, `manter/recompor (faixa do app: ±0,25% do peso por semana)`, `perder gordura (faixa do app: −0,5 a −1% do peso por semana)` ou `não informado.` |
| `- Peso (média de 7 dias):` | sim | hoje e 4, 8 e 12 semanas antes (omitir os que não tiverem pesagem) — `movingAverage` |
| `- Ritmo do peso:` | se houver 2 médias | kg/semana e %/semana nas últimas 4 e 12 semanas, com sinal `+`/`−` |
| `- Pesagens:` | sim | quantas nas últimas 4 semanas |
| `- Medidas (primeira → última nas últimas 12 semanas, em cm):` | se houver | só medidas com 2+ registros: cintura, peito, braço, coxa, quadril, pescoço, cada uma `a → b (±d)` |
| `- Cintura/altura:` | se houver altura e cintura | razão com 2 casas e as faixas NICE como no exemplo (a altura em cm **não** vai) |
| `- Gordura estimada:` | se houver | `≈ N%` inteiro, método, faixa provável e data; `Anterior pelo mesmo método: ≈ N% em dd/mm.` se houver. Nunca misturar métodos na comparação |
| `- Massa magra estimada:` | se houver % de gordura | `≈ N kg; FFMI normalizado ≈ X` |
| `- Alertas do app:` | se houver | os alertas do corpo calculados pelo app (ritmo fora da faixa, cintura subindo mais que braço e peito, medida estranha) |
| `- Treino nas mesmas 12 semanas:` | sim | frequência, recordes e em quantos exercícios o 1RM estimado subiu |
| `- Check-ins nas últimas 4 semanas:` | se houver | como no período |
| `- Pausa...` / `- Volta de pausa:` / `- Lesão:` | se houver | as mesmas linhas do treino |

Resposta: `exercicios` sempre `[]` (o Coach descarta o que vier ali); resumo e alertas falam do corpo.

## Quando mudar este contrato

Mudou uma linha aqui? Mude o app (`src/domain/coachFacts.ts`), o prompt do tipo (`prompt/<tipo>.md`),
os casos do tipo em `avaliacao/casos/` e rode só esses casos (`npm run avaliar -- --tipo <tipo>`, ver a
regra 7 do `CLAUDE.md` sobre a cota).
