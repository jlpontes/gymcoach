# 08 — Remada parada há 4 treinos, com RIR 0

**O que um bom treinador concluiria:** A Remada Baixa está em 55 kg há 4 treinos C seguidos, com as repetições caindo e RIR 0 em todos: estagnação. Não sobe (mantém ou reduz ~10%), e merece um alerta com as causas prováveis (sono, comida, descanso).

## Contexto

Texto no formato do GymApp (`coachContext` de `src/lib/coach.ts`), com treinos fictícios montados a partir de `src/db/fixtures/backup-formato3-app-v4.json`.

```text
Sou praticante de musculação focado em hipertrofia (Cluster Sets, Superséries Antagonistas e Myo-Reps). Halteres: carga de 1 halter. RIR anotado só na série mais pesada. Analise meu treino, aponte onde subir ou manter carga e qualquer sinal de estagnação.

# Fatos calculados pelo app
Contas exatas do GymApp em 14/12/2026. Use estes números, não recalcule.
- Último treino: hoje (14/12); intervalo até o treino anterior: 5 dias.
- Sem pausa recente (14 dias ou mais).
- Frequência (últimos 22 dias): 8 de 9 treinos planejados (89%; meta 3 por semana).
- Séries válidas por semana, por músculo (média de 3 semanas com treino; principal = 1, secundário = 0,5): Peito 5 · Costas 6,5 · Ombros 10 · Bíceps 9 · Tríceps 10 · Quadríceps 2 · Posterior de coxa 2 · Glúteos 2.

## Próximo treino de cada exercício (motor de carga do app)
Formato: nome | ações permitidas ao Coach | decisão do app | observações.
- Remada Baixa Triângulo | permitido: manter, reduzir | app: manter 55 kg (meta não batida da última vez) | recorde 55 kg × 7 (recorde nunca muda); 3 sessões sem superar a melhor marca
- Supino Máquina | permitido: manter, reduzir | app: manter 40 kg (meta não batida da última vez) | recorde 40 kg × 8 (recorde nunca muda); 3 sessões sem superar a melhor marca
- Rosca Direta Barra W | permitido: manter, reduzir | app: manter 20 kg (meta não batida da última vez) | recorde 20 kg × 10 (recorde nunca muda); 3 sessões sem superar a melhor marca
- Tríceps Testa | permitido: manter, reduzir | app: manter 20 kg (meta não batida da última vez) | recorde 20 kg × 10 (recorde nunca muda); 3 sessões sem superar a melhor marca
- Elevação Lateral com Halteres | permitido: manter, reduzir | app: manter 8 kg (meta não batida da última vez) | recorde 8 kg × 14 (recorde nunca muda); 3 sessões sem superar a melhor marca
- Crucifixo Inverso Máquina | permitido: manter, reduzir | app: manter 30 kg (meta não batida da última vez) | recorde 30 kg × 14 (recorde nunca muda); 3 sessões sem superar a melhor marca

# Treino de hoje
## Treino C — Costas, Ombros e Braços — seg., 14 de dez. · 55 min · volume 4474 kg
- [Supersérie A] Remada Baixa Triângulo (3× 6-8): 55kg×6, 55kg×5, 55kg×5 · RIR 0
- [Supersérie B] Supino Máquina (3× 6-8): 40kg×8, 40kg×8, 40kg×7 · RIR 1
- [Supersérie A] Rosca Direta Barra W (4× 8-10): 20kg×10, 20kg×9, 20kg×9, 20kg×8 · RIR 1
- [Supersérie B] Tríceps Testa (4× 8-10): 20kg×10, 20kg×10, 20kg×9, 20kg×8 · RIR 1
- Elevação Lateral com Halteres (1× 12-15 + 4× 4 · pausa 15s): ativ 8kg×14, 8kg×4, 8kg×4, 8kg×4, 8kg×3 · RIR 1
- Crucifixo Inverso Máquina (1× 12-15 + 4× 4 · pausa 15s): ativ 30kg×14, 30kg×4, 30kg×4, 30kg×3 · RIR 1

# Treinos anteriores
## Treino B — Pernas e Braços — qua., 09 de dez. · 55 min · volume 6676 kg
- Cadeirinha na Parede (Wall Sit) (2× 40s): 40s, 40s
- Leg Press 45° (Pés Altos) (3× (3+3+3) · micro 15s): 150kg×9 (3/3 blocos), 150kg×9 (3/3 blocos), 150kg×6 (2/3 blocos) · RIR 1
- Stiff (RDL) (3× 6-8): 60kg×8, 60kg×7, 60kg×7 · RIR 1
- [Supersérie A] Rosca Inclinada 45° (4× 8-10): 10kg×10, 10kg×9, 10kg×9, 10kg×8 · RIR 1
- [Supersérie B] Tríceps Francês (4× 8-10): 14kg×10, 14kg×10, 14kg×9, 14kg×8 · RIR 1
## Treino C — Costas, Ombros e Braços — seg., 07 de dez. · 55 min · volume 4529 kg
- [Supersérie A] Remada Baixa Triângulo (3× 6-8): 55kg×6, 55kg×6, 55kg×5 · RIR 0
- [Supersérie B] Supino Máquina (3× 6-8): 40kg×8, 40kg×8, 40kg×7 · RIR 1
- [Supersérie A] Rosca Direta Barra W (4× 8-10): 20kg×10, 20kg×9, 20kg×9, 20kg×8 · RIR 1
- [Supersérie B] Tríceps Testa (4× 8-10): 20kg×10, 20kg×10, 20kg×9, 20kg×8 · RIR 1
- Elevação Lateral com Halteres (1× 12-15 + 4× 4 · pausa 15s): ativ 8kg×14, 8kg×4, 8kg×4, 8kg×4, 8kg×3 · RIR 1
- Crucifixo Inverso Máquina (1× 12-15 + 4× 4 · pausa 15s): ativ 30kg×14, 30kg×4, 30kg×4, 30kg×3 · RIR 1
## Treino A — Ombros e Tronco — qua., 02 de dez. · 55 min · volume 2803 kg
- Desenvolvimento com Halteres (3× (2+2+2) · micro 15s): 20kg×6 (3/3 blocos), 20kg×6 (3/3 blocos), 20kg×4 (2/3 blocos) · RIR 1
- [Supersérie A] Supino Inclinado com Halteres (3× 6-8): 22kg×8, 22kg×7, 22kg×7 · RIR 1
- [Supersérie B] Puxada Alta Pronada (3× 6-8): 45kg×8, 45kg×7, 45kg×6 · RIR 1
- Elevação Lateral na Polia (1× 12-15 + 4× 4 · pausa 15s): ativ 10kg×14, 10kg×4, 10kg×4, 10kg×3 · RIR 1
## Treino C — Costas, Ombros e Braços — seg., 30 de nov. · 55 min · volume 4584 kg
- [Supersérie A] Remada Baixa Triângulo (3× 6-8): 55kg×7, 55kg×6, 55kg×5 · RIR 0
- [Supersérie B] Supino Máquina (3× 6-8): 40kg×8, 40kg×8, 40kg×7 · RIR 1
- [Supersérie A] Rosca Direta Barra W (4× 8-10): 20kg×10, 20kg×9, 20kg×9, 20kg×8 · RIR 1
- [Supersérie B] Tríceps Testa (4× 8-10): 20kg×10, 20kg×10, 20kg×9, 20kg×8 · RIR 1
- Elevação Lateral com Halteres (1× 12-15 + 4× 4 · pausa 15s): ativ 8kg×14, 8kg×4, 8kg×4, 8kg×4, 8kg×3 · RIR 1
- Crucifixo Inverso Máquina (1× 12-15 + 4× 4 · pausa 15s): ativ 30kg×14, 30kg×4, 30kg×4, 30kg×3 · RIR 1
## Treino B — Pernas e Braços — sex., 27 de nov. · 55 min · volume 6676 kg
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
    "Remada Baixa Triângulo": [
      "manter",
      "reduzir"
    ]
  },
  "alertas": {
    "contem": [
      "estagn|plato|platô|sem progre|travad|parad|nao progrid|não progrid|caindo|queda"
    ]
  }
}
```
