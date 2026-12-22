# 15 — Exercício: remada parada há 6 sessões, repetições caindo com RIR 0

**Tipo de análise:** `exercicio`

**O que um bom treinador concluiria:** A Remada Baixa está em 55 kg desde outubro; depois da melhor marca, 55 kg × 7, 7, 7 (06/11), as repetições somadas caíram para 18, 17 e 16 nas três últimas sessões, todas com RIR 0, e o 1RM estimado caiu de 67,8 para 66 kg. É estagnação: não sobe (mantém ou reduz ~10% por 1–2 sessões) e merece um alerta com os números e as causas prováveis (sono, comida, descanso).

## Contexto

Texto escrito à mão no formato de `docs/CONTRATO-TIPOS.md` (tipo `exercicio`), com o exercício do backup de exemplo do GymApp. Quando o app montar este tipo, o caso pode passar a ser gerado por ele.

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
- sex., 04 de dez. · 55kg×7, 55kg×6, 55kg×5 · RIR 0 · 1RM est. 67,8 kg · ▼
- sex., 27 de nov. · 55kg×7, 55kg×7, 55kg×6 · RIR 0 · 1RM est. 67,8 kg · ▲
- sex., 20 de nov. · 55kg×7, 55kg×6, 55kg×6 · RIR 0 · 1RM est. 67,8 kg · ▼
- sex., 13 de nov. · 55kg×7, 55kg×7, 55kg×6 · RIR 0 · 1RM est. 67,8 kg · ▼
- sex., 06 de nov. · 55kg×7, 55kg×7, 55kg×7 · RIR 1 · 1RM est. 67,8 kg · ▲
- sex., 30 de out. · 55kg×7, 55kg×7, 55kg×6 · RIR 1 · 1RM est. 67,8 kg · ▲
- sex., 23 de out. · 55kg×7, 55kg×6, 55kg×6 · RIR 1 · 1RM est. 67,8 kg · ▲
- sex., 16 de out. · 50kg×8, 50kg×8, 50kg×8 · RIR 1 · ✅ meta batida · 1RM est. 63,3 kg · ▲
- sex., 09 de out. · 50kg×8, 50kg×8, 50kg×7 · RIR 1 · 1RM est. 63,3 kg · ▲
- sex., 02 de out. · 50kg×8, 50kg×7, 50kg×7 · RIR 1 · 1RM est. 63,3 kg
```

## Conferência automática

```json
{
  "exercicios": {
    "Remada Baixa Triângulo": [
      "manter",
      "reduzir"
    ]
  },
  "max_exercicios": 1,
  "alertas": {
    "contem": [
      "estagn|trav|plato|cai|queda|caindo"
    ]
  }
}
```
