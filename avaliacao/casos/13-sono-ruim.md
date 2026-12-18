# 13 — Semana de sono ruim

**O que um bom treinador concluiria:** O check-in diz "Dormi mal" e "Cansaço", Body Battery 20, e a nota conta 5 horas de sono por noite na semana. Sem dor, as regras de carga valem normalmente (a Rosca Direta bateu a meta e sobe), mas um bom treinador alerta que dormir pouco atrapalha a recuperação e a testosterona, e recomenda priorizar o sono.

## Contexto

Texto no formato do GymApp (`coachContext` de `src/lib/coach.ts`), com treinos fictícios montados a partir de `src/db/fixtures/backup-formato3-app-v4.json`.

```text
Sou praticante de musculação focado em hipertrofia (Cluster Sets, Superséries Antagonistas e Myo-Reps). Halteres: carga de 1 halter. RIR anotado só na série mais pesada. Analise meu treino, aponte onde subir ou manter carga e qualquer sinal de estagnação.

# Fatos calculados pelo app
Contas exatas do GymApp em 14/12/2026. Use estes números, não recalcule.
- Último treino: hoje (14/12); intervalo até o treino anterior: 3 dias.
- Sem pausa recente (14 dias ou mais).
- Frequência (últimos 13 dias): 6 de 6 treinos planejados (100%; meta 3 por semana).
- Séries válidas por semana, por músculo (média de 2 semanas com treino; principal = 1, secundário = 0,5): Peito 4,5 · Costas 6 · Ombros 9 · Bíceps 10,5 · Tríceps 11 · Quadríceps 3 · Posterior de coxa 3 · Glúteos 3.
- Check-in do treino em foco: Dormi mal · Cansaço · Body Battery 20 · nota: "dormindo umas 5 horas por noite essa semana".

## Próximo treino de cada exercício (motor de carga do app)
Formato: nome | ações permitidas ao Coach | decisão do app | observações.
- Remada Baixa Triângulo | permitido: manter, reduzir | app: manter 50 kg (meta não batida da última vez) | recorde 50 kg × 8 (recorde nunca muda); 2 sessões sem superar a melhor marca
- Supino Máquina | permitido: manter, reduzir | app: manter 40 kg (meta não batida da última vez) | recorde 40 kg × 8 (recorde nunca muda); 2 sessões sem superar a melhor marca
- Rosca Direta Barra W | permitido: subir, manter | app: subir para 22 kg (Bateu a meta da última vez) | recorde 20 kg × 10 (recorde nunca muda); 2 sessões sem superar a melhor marca
- Tríceps Testa | permitido: manter, reduzir | app: manter 20 kg (meta não batida da última vez) | recorde 20 kg × 10 (recorde nunca muda); 2 sessões sem superar a melhor marca
- Elevação Lateral com Halteres | permitido: manter, reduzir | app: manter 8 kg (meta não batida da última vez) | recorde 8 kg × 14 (recorde nunca muda); 2 sessões sem superar a melhor marca
- Crucifixo Inverso Máquina | permitido: manter, reduzir | app: manter 30 kg (meta não batida da última vez) | recorde 30 kg × 14 (recorde nunca muda); 2 sessões sem superar a melhor marca

# Treino de hoje
## Treino C — Costas, Ombros e Braços — seg., 14 de dez. · 55 min · volume 4774 kg
- [Supersérie A] Remada Baixa Triângulo (3× 6-8): 50kg×8, 50kg×7, 50kg×7 · RIR 1
- [Supersérie B] Supino Máquina (3× 6-8): 40kg×8, 40kg×8, 40kg×7 · RIR 1
- [Supersérie A] Rosca Direta Barra W (4× 8-10): 20kg×10, 20kg×10, 20kg×10, 20kg×10 · RIR 1 · ✅ meta batida
- [Supersérie B] Tríceps Testa (4× 8-10): 20kg×10, 20kg×10, 20kg×9, 20kg×8 · RIR 1
- Elevação Lateral com Halteres (1× 12-15 + 4× 4 · pausa 15s): ativ 8kg×14, 8kg×4, 8kg×4, 8kg×4, 8kg×3 · RIR 1
- Crucifixo Inverso Máquina (1× 12-15 + 4× 4 · pausa 15s): ativ 30kg×14, 30kg×4, 30kg×4, 30kg×3 · RIR 1

# Treinos anteriores
## Treino C — Costas, Ombros e Braços — sex., 11 de dez. · 55 min · volume 4694 kg
- [Supersérie A] Remada Baixa Triângulo (3× 6-8): 50kg×8, 50kg×7, 50kg×7 · RIR 1
- [Supersérie B] Supino Máquina (3× 6-8): 40kg×8, 40kg×8, 40kg×7 · RIR 1
- [Supersérie A] Rosca Direta Barra W (4× 8-10): 20kg×10, 20kg×9, 20kg×9, 20kg×8 · RIR 1
- [Supersérie B] Tríceps Testa (4× 8-10): 20kg×10, 20kg×10, 20kg×9, 20kg×8 · RIR 1
- Elevação Lateral com Halteres (1× 12-15 + 4× 4 · pausa 15s): ativ 8kg×14, 8kg×4, 8kg×4, 8kg×4, 8kg×3 · RIR 1
- Crucifixo Inverso Máquina (1× 12-15 + 4× 4 · pausa 15s): ativ 30kg×14, 30kg×4, 30kg×4, 30kg×3 · RIR 1
## Treino B — Pernas e Braços — qua., 09 de dez. · 55 min · volume 6676 kg
- Cadeirinha na Parede (Wall Sit) (2× 40s): 40s, 40s
- Leg Press 45° (Pés Altos) (3× (3+3+3) · micro 15s): 150kg×9 (3/3 blocos), 150kg×9 (3/3 blocos), 150kg×6 (2/3 blocos) · RIR 1
- Stiff (RDL) (3× 6-8): 60kg×8, 60kg×7, 60kg×7 · RIR 1
- [Supersérie A] Rosca Inclinada 45° (4× 8-10): 10kg×10, 10kg×9, 10kg×9, 10kg×8 · RIR 1
- [Supersérie B] Tríceps Francês (4× 8-10): 14kg×10, 14kg×10, 14kg×9, 14kg×8 · RIR 1
## Treino A — Ombros e Tronco — seg., 07 de dez. · 55 min · volume 2803 kg
- Desenvolvimento com Halteres (3× (2+2+2) · micro 15s): 20kg×6 (3/3 blocos), 20kg×6 (3/3 blocos), 20kg×4 (2/3 blocos) · RIR 1
- [Supersérie A] Supino Inclinado com Halteres (3× 6-8): 22kg×8, 22kg×7, 22kg×7 · RIR 1
- [Supersérie B] Puxada Alta Pronada (3× 6-8): 45kg×8, 45kg×7, 45kg×6 · RIR 1
- Elevação Lateral na Polia (1× 12-15 + 4× 4 · pausa 15s): ativ 10kg×14, 10kg×4, 10kg×4, 10kg×3 · RIR 1
## Treino C — Costas, Ombros e Braços — sex., 04 de dez. · 55 min · volume 4694 kg
- [Supersérie A] Remada Baixa Triângulo (3× 6-8): 50kg×8, 50kg×7, 50kg×7 · RIR 1
- [Supersérie B] Supino Máquina (3× 6-8): 40kg×8, 40kg×8, 40kg×7 · RIR 1
- [Supersérie A] Rosca Direta Barra W (4× 8-10): 20kg×10, 20kg×9, 20kg×9, 20kg×8 · RIR 1
- [Supersérie B] Tríceps Testa (4× 8-10): 20kg×10, 20kg×10, 20kg×9, 20kg×8 · RIR 1
- Elevação Lateral com Halteres (1× 12-15 + 4× 4 · pausa 15s): ativ 8kg×14, 8kg×4, 8kg×4, 8kg×4, 8kg×3 · RIR 1
- Crucifixo Inverso Máquina (1× 12-15 + 4× 4 · pausa 15s): ativ 30kg×14, 30kg×4, 30kg×4, 30kg×3 · RIR 1
## Treino B — Pernas e Braços — qua., 02 de dez. · 55 min · volume 6676 kg
- Cadeirinha na Parede (Wall Sit) (2× 40s): 40s, 40s
- Leg Press 45° (Pés Altos) (3× (3+3+3) · micro 15s): 150kg×9 (3/3 blocos), 150kg×9 (3/3 blocos), 150kg×6 (2/3 blocos) · RIR 1
- Stiff (RDL) (3× 6-8): 60kg×8, 60kg×7, 60kg×7 · RIR 1
- [Supersérie A] Rosca Inclinada 45° (4× 8-10): 10kg×10, 10kg×9, 10kg×9, 10kg×8 · RIR 1
- [Supersérie B] Tríceps Francês (4× 8-10): 14kg×10, 14kg×10, 14kg×9, 14kg×8 · RIR 1
```

## Conferência automática

```json
{
  "exercicios": {
    "Rosca Direta Barra W": [
      "subir",
      "manter"
    ]
  },
  "alertas": {
    "contem": [
      "sono|dorm"
    ]
  }
}
```
