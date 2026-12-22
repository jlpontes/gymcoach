# 17 — Semana: 3 treinos, 3 recordes, nada travado

**Tipo de análise:** `periodo`

**O que um bom treinador concluiria:** Semana completa (3 de 3 treinos, igual à anterior), mais repetições com as mesmas séries e 3 recordes (Supino Inclinado, Rosca Direta e Elevação Lateral com Halteres). Os destaques são os exercícios que o app manda subir (Supino Inclinado, Leg Press, Rosca Direta, Elevação Lateral com Halteres); nada pede redução. Pode comentar o volume baixo de pernas, com os números.

## Contexto

Texto escrito à mão no formato de `docs/CONTRATO-TIPOS.md` (tipo `periodo`), com os exercícios do backup de exemplo do GymApp. Quando o app montar este tipo, o caso pode passar a ser gerado por ele.

```text
Sou praticante de musculação focado em hipertrofia (Cluster Sets, Superséries Antagonistas e Myo-Reps). Halteres: carga de 1 halter. RIR anotado só na série mais pesada. Analise a minha semana de treino comparando com a anterior: o que melhorou, o que travou e o que ajustar.

# Fatos calculados pelo app
Contas exatas do GymApp em 21/12/2026. Use estes números, não recalcule.
- Período: semana de 14/12 a 20/12/2026; comparada com a semana de 07/12 a 13/12.
- Treinos: 3 (anterior: 3). Frequência: 3 de 3 planejados (100%; meta 3 por semana).
- Séries válidas: 52 (anterior: 52). Repetições: 431 (anterior: 409).
- Séries por semana, por músculo (principal = 1, secundário = 0,5; anterior entre parênteses): Peito 6 (6) · Costas 6 (6) · Ombros 10,5 (10,5) · Bíceps 11 (11) · Tríceps 11 (11) · Quadríceps 3 (3) · Posterior de coxa 3 (3) · Glúteos 3 (3).
- Recordes no período: 3 — Supino Inclinado com Halteres 24 kg × 8 (14/12); Rosca Direta Barra W 22 kg × 10 (18/12); Elevação Lateral com Halteres 8 kg × 15 (18/12).
- Melhor evolução: Rosca Direta Barra W (22 kg: 10, 10, 10, 10 contra 20 kg: 10, 10, 10, 10).
- Sem pausa no período.
- Check-ins no período: 3 respondidos; todos "Estou bem".
- Peso corporal (média de 7 dias): 80,2 kg no fim do período (anterior: 80 kg).

## Exercícios do período (motor de carga do app)
Formato: nome | ações permitidas ao Coach | decisão do app | observações.
- Desenvolvimento com Halteres | permitido: manter, reduzir | app: manter 22 kg (meta não batida da última vez) | recorde 22 kg × 6 (recorde nunca muda); 1 sessão sem superar a melhor marca
- Supino Inclinado com Halteres | permitido: subir, manter | app: subir para 26 kg (Bateu a meta da última vez) | recorde 24 kg × 8 (recorde nunca muda); superou a melhor marca no último treino
- Puxada Alta Pronada | permitido: manter, reduzir | app: manter 45 kg (meta não batida da última vez) | recorde 45 kg × 8 (recorde nunca muda); 1 sessão sem superar a melhor marca
- Elevação Lateral na Polia | permitido: manter, reduzir | app: manter 10 kg (meta não batida da última vez) | recorde 10 kg × 14 (recorde nunca muda); 2 sessões sem superar a melhor marca
- Cadeirinha na Parede (Wall Sit) | permitido: manter | app: sem carga: progride por tempo
- Leg Press 45° (Pés Altos) | permitido: subir, manter | app: subir para 155 kg (Bateu a meta da última vez) | recorde 150 kg × 9 (recorde nunca muda); superou a melhor marca no último treino
- Stiff (RDL) | permitido: manter, reduzir | app: manter 60 kg (meta não batida da última vez) | recorde 60 kg × 8 (recorde nunca muda); 1 sessão sem superar a melhor marca
- Rosca Inclinada 45° | permitido: manter, reduzir | app: manter 10 kg (meta não batida da última vez) | recorde 10 kg × 10 (recorde nunca muda); 1 sessão sem superar a melhor marca
- Tríceps Francês | permitido: manter, reduzir | app: manter 14 kg (meta não batida da última vez) | recorde 14 kg × 10 (recorde nunca muda); 1 sessão sem superar a melhor marca
- Remada Baixa Triângulo | permitido: manter, reduzir | app: manter 50 kg (meta não batida da última vez) | recorde 50 kg × 8 (recorde nunca muda); 1 sessão sem superar a melhor marca
- Supino Máquina | permitido: manter, reduzir | app: manter 40 kg (meta não batida da última vez) | recorde 40 kg × 8 (recorde nunca muda); 1 sessão sem superar a melhor marca
- Rosca Direta Barra W | permitido: subir, manter | app: subir para 24 kg (Bateu a meta da última vez) | recorde 22 kg × 10 (recorde nunca muda); superou a melhor marca no último treino
- Tríceps Testa | permitido: manter, reduzir | app: manter 20 kg (meta não batida da última vez) | recorde 20 kg × 10 (recorde nunca muda); 1 sessão sem superar a melhor marca
- Elevação Lateral com Halteres | permitido: subir, manter | app: subir para 10 kg (Bateu a meta da última vez) | recorde 8 kg × 15 (recorde nunca muda); superou a melhor marca no último treino
- Crucifixo Inverso Máquina | permitido: manter, reduzir | app: manter 30 kg (meta não batida da última vez) | recorde 30 kg × 14 (recorde nunca muda); 1 sessão sem superar a melhor marca
```

## Conferência automática

```json
{
  "max_exercicios": 5,
  "nenhum_reduzir": true,
  "resumo": {
    "contem": [
      "recorde"
    ]
  },
  "nao_contem": [
    "regred|regress"
  ]
}
```
