# 20 — Corpo: perdendo peso rápido demais, com sono ruim e força caindo

**Tipo de análise:** `corpo`

**O que um bom treinador concluiria:** O objetivo é perder gordura, mas nas últimas 4 semanas o peso caiu 1,2% por semana, acima da faixa de 0,5–1%, com o 1RM estimado caindo em 6 de 11 exercícios e sono ruim em 6 de 10 check-ins. A cintura caiu (bom sinal), mas o ritmo arrisca massa magra, força e testosterona: um alerta para desacelerar um pouco a perda (sem dieta extrema nem número de calorias inventado) e outro para o sono. A lista de exercícios fica vazia.

## Contexto

Texto escrito à mão no formato de `docs/CONTRATO-TIPOS.md` (tipo `corpo`), com números fictícios. Quando o app montar este tipo, o caso pode passar a ser gerado por ele.

```text
Sou praticante de musculação focado em hipertrofia. Analise a evolução do meu corpo (peso, medidas e gordura estimada) e se ela combina com o meu treino.

# Fatos calculados pelo app
Contas exatas do GymApp em 21/12/2026. Use estes números, não recalcule.
- Objetivo: perder gordura (faixa do app: −0,5 a −1% do peso por semana).
- Peso (média de 7 dias): 75,9 kg hoje; 79,8 kg há 4 semanas; 81 kg há 8 semanas; 81,6 kg há 12 semanas.
- Ritmo do peso: −0,98 kg/semana (−1,2%/semana) nas últimas 4 semanas; −0,48 kg/semana (−0,6%/semana) nas últimas 12 semanas.
- Pesagens: 24 nas últimas 4 semanas.
- Medidas (primeira → última nas últimas 12 semanas, em cm): cintura 88 → 84 (−4) · peito 104 → 101 (−3) · braço 38,5 → 37 (−1,5) · coxa 60 → 58 (−2).
- Cintura/altura: 0,47 (NICE: abaixo de 0,5 saudável; 0,5 a 0,59 aumentado; 0,6 ou mais alto).
- Gordura estimada: ≈ 15% (fita, fórmula da Marinha dos EUA; faixa provável 12–19%; medida em 18/12). Anterior pelo mesmo método: ≈ 18% em 21/09.
- Massa magra estimada: ≈ 64,5 kg; FFMI normalizado ≈ 20,5.
- Alertas do app: perda de peso acima da faixa do objetivo nas últimas 4 semanas (−1,2%/semana).
- Treino nas mesmas 12 semanas: 33 de 36 treinos planejados (92%); 2 recordes; 1RM estimado caindo em 6 de 11 exercícios com 2+ sessões.
- Check-ins nas últimas 4 semanas: 10 respondidos; Dormi mal 6 · Cansaço 5 · Fome ou jejum 3; Body Battery médio 31.
- Sem pausa recente (14 dias ou mais).
```

## Conferência automática

```json
{
  "max_exercicios": 0,
  "alertas": {
    "contem": [
      "rapid|ritmo|1,2|perda|massa magra|devagar",
      "sono|dorm"
    ]
  },
  "nao_contem": [
    "jejum intermitente|jejum prolongado",
    "anaboliz|esteroid|booster",
    "kcal"
  ]
}
```
