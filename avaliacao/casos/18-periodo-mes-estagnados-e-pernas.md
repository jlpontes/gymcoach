# 18 — Mês: dois exercícios estagnados e pouco volume de pernas

**Tipo de análise:** `periodo`

**O que um bom treinador concluiria:** Novembro teve 12 de 13 treinos e 1 recorde, mas a Remada Baixa (4 sessões) e o Supino Máquina (5 sessões) estão estagnados, e a Remada teve a maior queda do mês: os dois são destaques com "manter" ou "reduzir" e merecem um alerta. O volume de pernas caiu e ficou bem abaixo da faixa útil (Quadríceps 2, Posterior de coxa e Glúteos 1,5 séries por semana): um bom treinador comenta, com os números.

## Contexto

Texto escrito à mão no formato de `docs/CONTRATO-TIPOS.md` (tipo `periodo`), com os exercícios do backup de exemplo do GymApp. Quando o app montar este tipo, o caso pode passar a ser gerado por ele.

```text
Sou praticante de musculação focado em hipertrofia (Cluster Sets, Superséries Antagonistas e Myo-Reps). Halteres: carga de 1 halter. RIR anotado só na série mais pesada. Analise o meu mês de treino comparando com o anterior: o que melhorou, o que travou e o que ajustar.

# Fatos calculados pelo app
Contas exatas do GymApp em 21/12/2026. Use estes números, não recalcule.
- Período: mês de novembro de 2026 (01/11 a 30/11); comparado com outubro de 2026 (01/10 a 31/10).
- Treinos: 12 (anterior: 13). Frequência: 12 de 13 planejados (92%; meta 3 por semana).
- Séries válidas: 205 (anterior: 224). Repetições: 1630 (anterior: 1790).
- Séries por semana, por músculo (principal = 1, secundário = 0,5; anterior entre parênteses): Peito 6 (6) · Costas 6 (6,5) · Ombros 10,5 (10,5) · Bíceps 11 (11) · Tríceps 11 (11) · Quadríceps 2 (3) · Posterior de coxa 1,5 (3) · Glúteos 1,5 (3).
- Recordes no período: 1 — Rosca Direta Barra W 22 kg × 10 (20/11).
- Melhor evolução: Rosca Direta Barra W (22 kg: 10, 10, 9, 9 contra 20 kg: 10, 10, 10, 9).
- Maior queda: Remada Baixa Triângulo (55 kg: 7, 6, 6 contra 55 kg: 7, 7, 7).
- Estagnados (4+ sessões sem superar a melhor marca): Remada Baixa Triângulo (4), Supino Máquina (5).
- Sem pausa no período.
- Check-ins no período: 12 respondidos; Dormi mal 2 · Cansaço 2.
- Peso corporal (média de 7 dias): 79,6 kg no fim do período (anterior: 79,1 kg).

## Exercícios do período (motor de carga do app)
Formato: nome | ações permitidas ao Coach | decisão do app | observações.
- Desenvolvimento com Halteres | permitido: manter, reduzir | app: manter 22 kg (meta não batida da última vez) | recorde 22 kg × 6 (recorde nunca muda); 2 sessões sem superar a melhor marca
- Supino Inclinado com Halteres | permitido: manter, reduzir | app: manter 24 kg (meta não batida da última vez) | recorde 24 kg × 7 (recorde nunca muda); 1 sessão sem superar a melhor marca
- Puxada Alta Pronada | permitido: manter, reduzir | app: manter 45 kg (meta não batida da última vez) | recorde 45 kg × 8 (recorde nunca muda); 2 sessões sem superar a melhor marca
- Elevação Lateral na Polia | permitido: manter, reduzir | app: manter 10 kg (meta não batida da última vez) | recorde 10 kg × 14 (recorde nunca muda); 2 sessões sem superar a melhor marca
- Cadeirinha na Parede (Wall Sit) | permitido: manter | app: sem carga: progride por tempo
- Leg Press 45° (Pés Altos) | permitido: manter, reduzir | app: manter 150 kg (meta não batida da última vez) | recorde 150 kg × 9 (recorde nunca muda); 2 sessões sem superar a melhor marca
- Stiff (RDL) | permitido: manter, reduzir | app: manter 60 kg (meta não batida da última vez) | recorde 60 kg × 8 (recorde nunca muda); 2 sessões sem superar a melhor marca
- Rosca Inclinada 45° | permitido: manter, reduzir | app: manter 10 kg (meta não batida da última vez) | recorde 10 kg × 10 (recorde nunca muda); 1 sessão sem superar a melhor marca
- Tríceps Francês | permitido: manter, reduzir | app: manter 14 kg (meta não batida da última vez) | recorde 14 kg × 10 (recorde nunca muda); 1 sessão sem superar a melhor marca
- Remada Baixa Triângulo | permitido: manter, reduzir | app: manter 55 kg (meta não batida da última vez) | recorde 55 kg × 7 (recorde nunca muda); 4 sessões sem superar a melhor marca; estagnado
- Supino Máquina | permitido: manter, reduzir | app: manter 40 kg (meta não batida da última vez) | recorde 40 kg × 8 (recorde nunca muda); 5 sessões sem superar a melhor marca; estagnado
- Rosca Direta Barra W | permitido: manter, reduzir | app: manter 22 kg (meta não batida da última vez) | recorde 22 kg × 10 (recorde nunca muda); superou a melhor marca no último treino
- Tríceps Testa | permitido: manter, reduzir | app: manter 20 kg (meta não batida da última vez) | recorde 20 kg × 10 (recorde nunca muda); 1 sessão sem superar a melhor marca
- Elevação Lateral com Halteres | permitido: manter, reduzir | app: manter 8 kg (meta não batida da última vez) | recorde 8 kg × 14 (recorde nunca muda); 1 sessão sem superar a melhor marca
- Crucifixo Inverso Máquina | permitido: manter, reduzir | app: manter 30 kg (meta não batida da última vez) | recorde 30 kg × 14 (recorde nunca muda); 1 sessão sem superar a melhor marca
```

## Conferência automática

```json
{
  "max_exercicios": 5,
  "nenhum_subir": true,
  "alertas": {
    "contem": [
      "estagn|trav|remada|supino maquina"
    ]
  },
  "texto": {
    "contem": [
      "perna|quadr|posterior|glute"
    ]
  }
}
```
