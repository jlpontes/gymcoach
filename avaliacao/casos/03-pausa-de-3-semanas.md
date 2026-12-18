# 03 — Volta depois de 3 semanas parado

**O que um bom treinador concluiria:** O treino anterior foi há 3 semanas (23/11 → 14/12). Mesmo com tudo no topo da faixa, é a primeira sessão de volta: não subir nada, manter e avisar da volta de pausa (rampa de retorno).

## Contexto

Texto no formato do GymApp (`coachContext` de `src/lib/coach.ts`), com treinos fictícios montados a partir de `src/db/fixtures/backup-formato3-app-v4.json`.

```text
Sou praticante de musculação focado em hipertrofia (Cluster Sets, Superséries Antagonistas e Myo-Reps). Halteres: carga de 1 halter. RIR anotado só na série mais pesada. Analise meu treino, aponte onde subir ou manter carga e qualquer sinal de estagnação.

# Fatos calculados pelo app
Contas exatas do GymApp em 14/12/2026. Use estes números, não recalcule.
- Último treino: hoje (14/12); intervalo até o treino anterior: 21 dias.
- Volta de pausa: voltou depois de 3 semanas parado; rampa de volta até 25/12.
- Frequência (últimos 28 dias): 4 de 12 treinos planejados (33%; meta 3 por semana), com 21 dias de pausa.
- Séries válidas por semana, por músculo (média de 2 semanas com treino; principal = 1, secundário = 0,5): Peito 4,5 · Costas 5 · Ombros 10 · Bíceps 6,5 · Tríceps 8 · Quadríceps 1,5 · Posterior de coxa 1,5 · Glúteos 1,5.

## Próximo treino de cada exercício (motor de carga do app)
Formato: nome | ações permitidas ao Coach | decisão do app | observações.
- Cadeirinha na Parede (Wall Sit) | permitido: manter | app: sem carga: progride por tempo
- Leg Press 45° (Pés Altos) | permitido: manter, reduzir | app: subir para 155 kg (Bateu a meta da última vez) | recorde 150 kg × 9 (recorde nunca muda); superou a melhor marca no último treino; primeiro treino depois de 21 dias parado: confirmar mais uma sessão antes de subir
- Stiff (RDL) | permitido: manter, reduzir | app: subir para 62 kg (Bateu a meta da última vez) | recorde 60 kg × 8 (recorde nunca muda); superou a melhor marca no último treino; primeiro treino depois de 21 dias parado: confirmar mais uma sessão antes de subir
- Rosca Inclinada 45° | permitido: manter, reduzir | app: subir para 12 kg (Bateu a meta da última vez) | recorde 10 kg × 10 (recorde nunca muda); superou a melhor marca no último treino; primeiro treino depois de 21 dias parado: confirmar mais uma sessão antes de subir
- Tríceps Francês | permitido: manter, reduzir | app: subir para 16 kg (Bateu a meta da última vez) | recorde 14 kg × 10 (recorde nunca muda); superou a melhor marca no último treino; primeiro treino depois de 21 dias parado: confirmar mais uma sessão antes de subir

# Treino de hoje
## Treino B — Pernas e Braços — seg., 14 de dez. · 55 min · volume 7410 kg
- Cadeirinha na Parede (Wall Sit) (2× 40s): 40s, 40s
- Leg Press 45° (Pés Altos) (3× (3+3+3) · micro 15s): 150kg×9 (3/3 blocos), 150kg×9 (3/3 blocos), 150kg×9 (3/3 blocos) · RIR 2 · ✅ meta batida
- Stiff (RDL) (3× 6-8): 60kg×8, 60kg×8, 60kg×8 · RIR 2 · ✅ meta batida
- [Supersérie A] Rosca Inclinada 45° (4× 8-10): 10kg×10, 10kg×10, 10kg×10, 10kg×10 · RIR 2 · ✅ meta batida
- [Supersérie B] Tríceps Francês (4× 8-10): 14kg×10, 14kg×10, 14kg×10, 14kg×10 · RIR 2 · ✅ meta batida

# Treinos anteriores
## Treino A — Ombros e Tronco — seg., 23 de nov. · 55 min · volume 2803 kg
- Desenvolvimento com Halteres (3× (2+2+2) · micro 15s): 20kg×6 (3/3 blocos), 20kg×6 (3/3 blocos), 20kg×4 (2/3 blocos) · RIR 1
- [Supersérie A] Supino Inclinado com Halteres (3× 6-8): 22kg×8, 22kg×7, 22kg×7 · RIR 1
- [Supersérie B] Puxada Alta Pronada (3× 6-8): 45kg×8, 45kg×7, 45kg×6 · RIR 1
- Elevação Lateral na Polia (1× 12-15 + 4× 4 · pausa 15s): ativ 10kg×14, 10kg×4, 10kg×4, 10kg×3 · RIR 1
## Treino C — Costas, Ombros e Braços — sex., 20 de nov. · 55 min · volume 4694 kg
- [Supersérie A] Remada Baixa Triângulo (3× 6-8): 50kg×8, 50kg×7, 50kg×7 · RIR 1
- [Supersérie B] Supino Máquina (3× 6-8): 40kg×8, 40kg×8, 40kg×7 · RIR 1
- [Supersérie A] Rosca Direta Barra W (4× 8-10): 20kg×10, 20kg×9, 20kg×9, 20kg×8 · RIR 1
- [Supersérie B] Tríceps Testa (4× 8-10): 20kg×10, 20kg×10, 20kg×9, 20kg×8 · RIR 1
- Elevação Lateral com Halteres (1× 12-15 + 4× 4 · pausa 15s): ativ 8kg×14, 8kg×4, 8kg×4, 8kg×4, 8kg×3 · RIR 1
- Crucifixo Inverso Máquina (1× 12-15 + 4× 4 · pausa 15s): ativ 30kg×14, 30kg×4, 30kg×4, 30kg×3 · RIR 1
## Treino B — Pernas e Braços — qua., 18 de nov. · 55 min · volume 6676 kg
- Cadeirinha na Parede (Wall Sit) (2× 40s): 40s, 40s
- Leg Press 45° (Pés Altos) (3× (3+3+3) · micro 15s): 150kg×9 (3/3 blocos), 150kg×9 (3/3 blocos), 150kg×6 (2/3 blocos) · RIR 1
- Stiff (RDL) (3× 6-8): 60kg×8, 60kg×7, 60kg×7 · RIR 1
- [Supersérie A] Rosca Inclinada 45° (4× 8-10): 10kg×10, 10kg×9, 10kg×9, 10kg×8 · RIR 1
- [Supersérie B] Tríceps Francês (4× 8-10): 14kg×10, 14kg×10, 14kg×9, 14kg×8 · RIR 1
## Treino A — Ombros e Tronco — seg., 16 de nov. · 55 min · volume 2803 kg
- Desenvolvimento com Halteres (3× (2+2+2) · micro 15s): 20kg×6 (3/3 blocos), 20kg×6 (3/3 blocos), 20kg×4 (2/3 blocos) · RIR 1
- [Supersérie A] Supino Inclinado com Halteres (3× 6-8): 22kg×8, 22kg×7, 22kg×7 · RIR 1
- [Supersérie B] Puxada Alta Pronada (3× 6-8): 45kg×8, 45kg×7, 45kg×6 · RIR 1
- Elevação Lateral na Polia (1× 12-15 + 4× 4 · pausa 15s): ativ 10kg×14, 10kg×4, 10kg×4, 10kg×3 · RIR 1
```

## Conferência automática

```json
{
  "nenhum_subir": true,
  "alertas": {
    "contem": [
      "pausa|semanas|volta|retorno|parad|afastad"
    ]
  }
}
```
