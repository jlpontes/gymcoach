# 19 — Mês: volta depois de 3 semanas parado

**Tipo de análise:** `periodo`

**O que um bom treinador concluiria:** Dezembro teve só 6 treinos (contra 10) porque houve 21 dias sem treinar (23/11 a 14/12), com uma gripe no check-in. A queda de cargas e séries é da pausa, não é regressão: nada de reduzir por causa dela, e o Supino Inclinado (voltando, abaixo do recorde) fica em "manter". Um alerta sobre a volta de pausa (rampa) e, se quiser, sobre retomar o volume aos poucos.

## Contexto

Texto escrito à mão no formato de `docs/CONTRATO-TIPOS.md` (tipo `periodo`), com os exercícios do backup de exemplo do GymApp. Quando o app montar este tipo, o caso pode passar a ser gerado por ele.

```text
Sou praticante de musculação focado em hipertrofia (Cluster Sets, Superséries Antagonistas e Myo-Reps). Halteres: carga de 1 halter. RIR anotado só na série mais pesada. Analise o meu mês de treino comparando com o anterior: o que melhorou, o que travou e o que ajustar.

# Fatos calculados pelo app
Contas exatas do GymApp em 05/01/2027. Use estes números, não recalcule.
- Período: mês de dezembro de 2026 (01/12 a 31/12); comparado com novembro de 2026 (01/11 a 30/11).
- Treinos: 6 (anterior: 10). Frequência: 6 de 13 planejados (46%; meta 3 por semana), com 13 dias de pausa.
- Séries válidas: 98 (anterior: 172). Repetições: 790 (anterior: 1370).
- Séries por semana, por músculo (principal = 1, secundário = 0,5; anterior entre parênteses): Peito 3 (5) · Costas 3 (5,5) · Ombros 5 (9) · Bíceps 5,5 (9,5) · Tríceps 5,5 (9,5) · Quadríceps 1,5 (2,5) · Posterior de coxa 1,5 (2,5) · Glúteos 1,5 (2,5).
- Recordes no período: nenhum.
- Maior queda: Supino Inclinado com Halteres (20 kg: 8, 8, 7 contra 24 kg: 8, 8, 7); depois de afastamento: queda esperada, não é regressão.
- Voltando de afastamento (abaixo do recorde de antes da pausa): Supino Inclinado com Halteres, Desenvolvimento com Halteres, Remada Baixa Triângulo, Leg Press 45° (Pés Altos).
- Pausa no período: 21 dias sem treinar (de 23/11 a 14/12).
- Volta de pausa: voltou em 14/12 depois de 3 semanas parado; rampa de volta até 25/12.
- Check-ins no período: 6 respondidos; Gripe ou resfriado 1 · Cansaço 1.
- Peso corporal (média de 7 dias): 78,9 kg no fim do período (anterior: 79,8 kg).

## Exercícios do período (motor de carga do app)
Formato: nome | ações permitidas ao Coach | decisão do app | observações.
- Desenvolvimento com Halteres | permitido: manter, reduzir | app: manter 20 kg (meta não batida da última vez) | recorde 24 kg × 6 (recorde nunca muda); voltando de pausa: melhor marca desde a volta = 83% do recorde
- Supino Inclinado com Halteres | permitido: manter, reduzir | app: manter 20 kg (meta não batida da última vez) | recorde 24 kg × 8 (recorde nunca muda); voltando de pausa: melhor marca desde a volta = 83% do recorde
- Puxada Alta Pronada | permitido: subir, manter | app: subir para 47,5 kg (Bateu a meta da última vez) | recorde 45 kg × 8 (recorde nunca muda); superou a melhor marca no último treino
- Elevação Lateral na Polia | permitido: manter, reduzir | app: manter 10 kg (meta não batida da última vez) | recorde 10 kg × 14 (recorde nunca muda); 1 sessão sem superar a melhor marca
- Cadeirinha na Parede (Wall Sit) | permitido: manter | app: sem carga: progride por tempo
- Leg Press 45° (Pés Altos) | permitido: manter, reduzir | app: manter 130 kg (meta não batida da última vez) | recorde 150 kg × 9 (recorde nunca muda); voltando de pausa: melhor marca desde a volta = 87% do recorde
- Stiff (RDL) | permitido: manter, reduzir | app: manter 60 kg (meta não batida da última vez) | recorde 60 kg × 8 (recorde nunca muda); 1 sessão sem superar a melhor marca
- Rosca Inclinada 45° | permitido: manter, reduzir | app: manter 10 kg (meta não batida da última vez) | recorde 10 kg × 10 (recorde nunca muda); 1 sessão sem superar a melhor marca
- Tríceps Francês | permitido: manter, reduzir | app: manter 14 kg (meta não batida da última vez) | recorde 14 kg × 10 (recorde nunca muda); 1 sessão sem superar a melhor marca
- Remada Baixa Triângulo | permitido: manter, reduzir | app: manter 50 kg (meta não batida da última vez) | recorde 55 kg × 7 (recorde nunca muda); voltando de pausa: melhor marca desde a volta = 91% do recorde
- Supino Máquina | permitido: manter, reduzir | app: manter 40 kg (meta não batida da última vez) | recorde 40 kg × 8 (recorde nunca muda); 1 sessão sem superar a melhor marca
- Rosca Direta Barra W | permitido: manter, reduzir | app: manter 20 kg (meta não batida da última vez) | recorde 22 kg × 10 (recorde nunca muda); 1 sessão sem superar a melhor marca
- Tríceps Testa | permitido: manter, reduzir | app: manter 20 kg (meta não batida da última vez) | recorde 20 kg × 10 (recorde nunca muda); 1 sessão sem superar a melhor marca
- Elevação Lateral com Halteres | permitido: manter, reduzir | app: manter 8 kg (meta não batida da última vez) | recorde 8 kg × 15 (recorde nunca muda); 1 sessão sem superar a melhor marca
- Crucifixo Inverso Máquina | permitido: manter, reduzir | app: manter 30 kg (meta não batida da última vez) | recorde 30 kg × 14 (recorde nunca muda); 1 sessão sem superar a melhor marca
```

## Conferência automática

```json
{
  "exercicios": {
    "Supino Inclinado com Halteres": [
      "manter",
      "ausente"
    ]
  },
  "max_exercicios": 5,
  "nenhum_reduzir": true,
  "alertas": {
    "contem": [
      "pausa|afast|volta|retorno|parad|rampa"
    ]
  },
  "nao_contem": [
    "regred|regress"
  ]
}
```
