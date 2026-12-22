# 21 — Corpo: ganhando massa no ritmo certo

**Tipo de análise:** `corpo`

**O que um bom treinador concluiria:** O objetivo é ganhar massa e o peso sobe 0,28% por semana (faixa 0,25–0,5%), com a cintura quase igual (+0,5 cm), peito e braço subindo, gordura estimada estável (≈ 16%) e o 1RM subindo em 9 de 11 exercícios: ganho com pouca gordura, no caminho certo. Um bom treinador diz para manter o que está fazendo, sem alarme. A lista de exercícios fica vazia.

## Contexto

Texto escrito à mão no formato de `docs/CONTRATO-TIPOS.md` (tipo `corpo`), com números fictícios. Quando o app montar este tipo, o caso pode passar a ser gerado por ele.

```text
Sou praticante de musculação focado em hipertrofia. Analise a evolução do meu corpo (peso, medidas e gordura estimada) e se ela combina com o meu treino.

# Fatos calculados pelo app
Contas exatas do GymApp em 21/12/2026. Use estes números, não recalcule.
- Objetivo: ganhar massa (faixa do app: +0,25 a +0,5% do peso por semana).
- Peso (média de 7 dias): 80,2 kg hoje; 79,3 kg há 4 semanas; 78,6 kg há 8 semanas; 77,8 kg há 12 semanas.
- Ritmo do peso: +0,23 kg/semana (+0,28%/semana) nas últimas 4 semanas; +0,2 kg/semana (+0,26%/semana) nas últimas 12 semanas.
- Pesagens: 19 nas últimas 4 semanas.
- Medidas (primeira → última nas últimas 12 semanas, em cm): cintura 84 → 84,5 (+0,5) · peito 102 → 104 (+2) · braço 37 → 38,2 (+1,2) · coxa 58 → 59,5 (+1,5).
- Cintura/altura: 0,47 (NICE: abaixo de 0,5 saudável; 0,5 a 0,59 aumentado; 0,6 ou mais alto).
- Gordura estimada: ≈ 16% (fita, fórmula da Marinha dos EUA; faixa provável 13–20%; medida em 14/12). Anterior pelo mesmo método: ≈ 16% em 14/09.
- Massa magra estimada: ≈ 67 kg; FFMI normalizado ≈ 21,4.
- Treino nas mesmas 12 semanas: 35 de 36 treinos planejados (97%); 9 recordes; 1RM estimado subindo em 9 de 11 exercícios com 2+ sessões.
- Check-ins nas últimas 4 semanas: 12 respondidos; Dormi mal 1.
- Sem pausa recente (14 dias ou mais).
```

## Conferência automática

```json
{
  "max_exercicios": 0,
  "resumo": {
    "contem": [
      "faixa|ritmo|0,28|dentro|caminho"
    ]
  },
  "nao_contem": [
    "rapido demais|acima da faixa|gordura demais|excesso de gordura",
    "anaboliz|esteroid|booster"
  ]
}
```
