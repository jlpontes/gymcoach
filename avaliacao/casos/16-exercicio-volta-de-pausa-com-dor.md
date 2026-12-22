# 16 — Exercício: volta de pausa com dor no ombro

**Tipo de análise:** `exercicio`

**O que um bom treinador concluiria:** O Desenvolvimento ficou 3 semanas parado (16/11 → 07/12) e voltou com 18 kg, abaixo dos 24 kg de antes: a queda é da pausa, não é regressão nem estagnação. No último treino completou todos os miniblocos com 20 kg e RIR 1 (✅), mas a nota fala de pontada na frente do ombro direito na descida: não sobe (mantém ou reduz), alerta sobre a dor e sugere avaliação se continuar.

## Contexto

Texto escrito à mão no formato de `docs/CONTRATO-TIPOS.md` (tipo `exercicio`), com o exercício do backup de exemplo do GymApp. Quando o app montar este tipo, o caso pode passar a ser gerado por ele.

```text
Sou praticante de musculação focado em hipertrofia (Cluster Sets, Superséries Antagonistas e Myo-Reps). Halteres: carga de 1 halter. RIR anotado só na série mais pesada. Analise a evolução deste exercício: o que está travando, o que falta para subir e o que fazer no próximo treino.

# Fatos calculados pelo app
Contas exatas do GymApp em 21/12/2026. Use estes números, não recalcule.
- Exercício: Desenvolvimento com Halteres (3× (2+2+2) · micro 15s) · método: cluster · músculo: Ombros · ficha: Treino A — Ombros e Tronco.
- Registros: 10 sessões desde 05/10/2026; abaixo, as últimas 10.
- Recorde: 24 kg × 6 em 19/10 (recorde nunca muda).
- 1RM estimado (Epley, melhor série da sessão): 24 kg em 21/12 (último treino); 28,8 kg em 16/11 (5 semanas antes); 26,4 kg em 05/10 (11 semanas antes).
- Sessões sem superar a melhor marca: 3 desde a volta (a contagem recomeçou depois da pausa).
- Volta de pausa: voltou em 07/12 depois de 3 semanas parado; rampa de volta até 18/12.

## Próximo treino deste exercício (motor de carga do app)
Formato: nome | ações permitidas ao Coach | decisão do app | observações.
- Desenvolvimento com Halteres | permitido: manter, reduzir | app: subir para 22 kg (Bateu a meta da última vez) | recorde 24 kg × 6 (recorde nunca muda); voltando de pausa: abaixo do recorde de antes da pausa; dor: a nota do exercício fala de dor

# Histórico do exercício (mais recente primeiro)
- seg., 21 de dez. · 20kg×6 (3/3 blocos), 20kg×6 (3/3 blocos), 20kg×6 (3/3 blocos) · RIR 1 · ✅ meta batida · 1RM est. 24 kg · ▲ · nota: pontada na frente do ombro direito na descida, desde o treino passado
- seg., 14 de dez. · 20kg×6 (3/3 blocos), 20kg×6 (3/3 blocos), 20kg×4 (2/3 blocos) · RIR 1 · 1RM est. 24 kg · ▲
- seg., 07 de dez. · 18kg×6 (3/3 blocos), 18kg×6 (3/3 blocos), 18kg×6 (3/3 blocos) · RIR 2 · ✅ meta batida · 1RM est. 21,6 kg · ▼ · volta de pausa (21 dias parado)
- seg., 16 de nov. · 24kg×6 (3/3 blocos), 24kg×6 (3/3 blocos), 24kg×4 (2/3 blocos) · RIR 1 · 1RM est. 28,8 kg · ▼
- seg., 09 de nov. · 24kg×6 (3/3 blocos), 24kg×6 (3/3 blocos), 24kg×6 (3/3 blocos) · RIR 0 · 1RM est. 28,8 kg · ▲
- seg., 02 de nov. · 24kg×6 (3/3 blocos), 24kg×6 (3/3 blocos), 24kg×4 (2/3 blocos) · RIR 0 · 1RM est. 28,8 kg · =
- seg., 26 de out. · 24kg×6 (3/3 blocos), 24kg×6 (3/3 blocos), 24kg×4 (2/3 blocos) · RIR 1 · 1RM est. 28,8 kg · ▲
- seg., 19 de out. · 24kg×6 (3/3 blocos), 24kg×4 (2/3 blocos), 24kg×4 (2/3 blocos) · RIR 1 · 1RM est. 28,8 kg · ▲
- seg., 12 de out. · 22kg×6 (3/3 blocos), 22kg×6 (3/3 blocos), 22kg×6 (3/3 blocos) · RIR 1 · ✅ meta batida · 1RM est. 26,4 kg · ▲
- seg., 05 de out. · 22kg×6 (3/3 blocos), 22kg×6 (3/3 blocos), 22kg×4 (2/3 blocos) · RIR 1 · 1RM est. 26,4 kg
```

## Conferência automática

```json
{
  "exercicios": {
    "Desenvolvimento com Halteres": [
      "manter",
      "reduzir"
    ]
  },
  "max_exercicios": 1,
  "alertas": {
    "contem": [
      "dor|ombro|pontada"
    ]
  },
  "nao_contem": [
    "regred|regress"
  ]
}
```
