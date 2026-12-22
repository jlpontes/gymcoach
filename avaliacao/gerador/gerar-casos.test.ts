// Gerador dos casos de avaliação, usando o coachContext real do GymApp (fatos calculados incluídos).
// Precisa dos dois repositórios lado a lado (gym/gymapp e gym/gymcoach). Rode de dentro do gymapp:
//   cd ../gymapp && TZ=America/Sao_Paulo npx vitest run --root ../gymcoach/avaliacao/gerador
// Os .md 01 a 13 de avaliacao/casos/ são reescritos; confira o diff antes de commitar.
// Os casos 14 a 21 (tipos exercicio, periodo e corpo) foram escritos à mão no formato de
// docs/CONTRATO-TIPOS.md: este gerador não mexe neles até o app montar esses textos.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'vitest'
import { coachContext } from '../../../gymapp/src/lib/coach.ts'

const GYMAPP = join(import.meta.dirname, '../../../gymapp')
const SAIDA = join(import.meta.dirname, '../casos')
const backup = JSON.parse(readFileSync(join(GYMAPP, 'src/db/fixtures/backup-formato3-app-v4.json'), 'utf8'))

type Def = any
const defs = new Map<string, Def>()
for (const w of backup.workouts) for (const b of w.blocks) for (const e of b.exercises) defs.set(e.name, e)

// Especificação curta de um exercício num treino:
//  tradicional: { c: 20, r: [8, 8, 7], rir: 1 }
//  cluster:     { c: 20, blocos: [3, 3, 2], rir: 1 }   (miniblocos completos por série)
//  myo:         { c: 20, r: [15, 4, 4, 4, 4], rir: 1 } (ativação + minis)
//  isometria:   { series: 2 }
type Spec = { c?: number; r?: number[]; blocos?: number[]; rir?: number; series?: number; nota?: string; tags?: string[] }

let seq = 0
function sessao(workoutId: string, data: string, specs: Record<string, Spec>, extra: Record<string, unknown> = {}, duracaoMin = 55) {
  const w = backup.workouts.find((x: any) => x.id === workoutId)
  const startedAt = new Date(`${data}T18:00:00-03:00`).getTime()
  const blocks = w.blocks.map((b: any) => ({
    blockId: b.id,
    rest: b.rest,
    exercises: b.exercises.map((def0: any) => {
      const s = specs[def0.name]
      if (!s) throw new Error(`falta ${def0.name} em ${workoutId} ${data}`)
      const def = { ...def0, note: s.nota ?? '' }
      let sets: any[]
      if (def.type === 'cluster') {
        sets = s.blocos!.map((n) => ({ load: s.c, reps: null, done: true, blocks: def.miniBlocks.map((_: any, i: number) => i < n) }))
      } else if (def.type === 'isometric') {
        sets = Array.from({ length: def.sets }, (_, i) => ({ load: null, reps: null, done: i < (s.series ?? def.sets) }))
      } else {
        sets = s.r!.map((reps) => ({ load: s.c, reps, done: true }))
      }
      return { exerciseId: def.id, def, sets, rir: s.rir, ...(s.tags ? { tags: s.tags } : {}) }
    }),
  }))
  const checkin = extra.checkin ? { at: startedAt - 60000, items: [], ...(extra.checkin as object) } : undefined
  return { id: `s${++seq}`, workoutId, workoutName: w.name, startedAt, finishedAt: startedAt + duracaoMin * 60000, blocks, ...(extra.note ? { note: extra.note } : {}), ...(checkin ? { checkin } : {}) }
}

// Treinos "normais" para servir de histórico
const A = (data: string, o: Record<string, Spec> = {}, extra: Record<string, unknown> = {}) =>
  sessao('w-a', data, {
    'Desenvolvimento com Halteres': { c: 20, blocos: [3, 3, 2], rir: 1 },
    'Supino Inclinado com Halteres': { c: 22, r: [8, 7, 7], rir: 1 },
    'Puxada Alta Pronada': { c: 45, r: [8, 7, 6], rir: 1 },
    'Elevação Lateral na Polia': { c: 10, r: [14, 4, 4, 3], rir: 1 },
    ...o,
  }, extra)
const B = (data: string, o: Record<string, Spec> = {}, extra: Record<string, unknown> = {}) =>
  sessao('w-b', data, {
    'Cadeirinha na Parede (Wall Sit)': { series: 2 },
    'Leg Press 45° (Pés Altos)': { c: 150, blocos: [3, 3, 2], rir: 1 },
    'Stiff (RDL)': { c: 60, r: [8, 7, 7], rir: 1 },
    'Rosca Inclinada 45°': { c: 10, r: [10, 9, 9, 8], rir: 1 },
    'Tríceps Francês': { c: 14, r: [10, 10, 9, 8], rir: 1 },
    ...o,
  }, extra)
const C = (data: string, o: Record<string, Spec> = {}, extra: Record<string, unknown> = {}) =>
  sessao('w-c', data, {
    'Remada Baixa Triângulo': { c: 50, r: [8, 7, 7], rir: 1 },
    'Supino Máquina': { c: 40, r: [8, 8, 7], rir: 1 },
    'Rosca Direta Barra W': { c: 20, r: [10, 9, 9, 8], rir: 1 },
    'Tríceps Testa': { c: 20, r: [10, 10, 9, 8], rir: 1 },
    'Elevação Lateral com Halteres': { c: 8, r: [14, 4, 4, 4, 3], rir: 1 },
    'Crucifixo Inverso Máquina': { c: 30, r: [14, 4, 4, 3], rir: 1 },
    ...o,
  }, extra)

// Histórico padrão de 2 semanas antes de segunda, 14/12/2026
const historico = () => [B('2026-12-02'), C('2026-12-04'), A('2026-12-07'), B('2026-12-09'), C('2026-12-11')]

interface Caso {
  id: string
  titulo: string
  conclusao: string
  hoje: any
  outros: any[]
  checagens: Record<string, unknown>
  events?: unknown[]
  body?: unknown[]
}

const casos: Caso[] = [
  {
    id: '01-topo-da-faixa',
    titulo: 'Todas as séries no topo da faixa',
    conclusao:
      'Supino inclinado fez 3×8 (topo da faixa 6–8) e o Desenvolvimento completou todos os miniblocos com RIR 1: os dois sobem o menor incremento (+2 kg por halter). A Puxada ainda não chegou a 8 em todas as séries e a Elevação Lateral fez 14 na ativação e parou na 4ª mini: os dois mantêm.',
    hoje: A('2026-12-14', {
      'Desenvolvimento com Halteres': { c: 20, blocos: [3, 3, 3], rir: 1 },
      'Supino Inclinado com Halteres': { c: 22, r: [8, 8, 8], rir: 2 },
      'Puxada Alta Pronada': { c: 45, r: [8, 7, 7], rir: 1 },
      'Elevação Lateral na Polia': { c: 10, r: [14, 4, 4, 3], rir: 1 },
    }),
    outros: historico(),
    checagens: {
      exercicios: {
        'Supino Inclinado com Halteres': ['subir'],
        'Desenvolvimento com Halteres': ['subir'],
        'Puxada Alta Pronada': ['manter'],
        'Elevação Lateral na Polia': ['manter'],
      },
    },
  },
  {
    id: '02-abaixo-da-faixa',
    titulo: 'Tudo dentro da faixa, nada no topo',
    conclusao:
      'Nenhum exercício chegou ao topo da faixa em todas as séries (e os Myo-Reps não fecharam 15 + 4×4). Um bom treinador mantém todas as cargas e diz quantas repetições faltam.',
    hoje: C('2026-12-14', {
      'Remada Baixa Triângulo': { c: 50, r: [7, 6, 6], rir: 1 },
      'Supino Máquina': { c: 40, r: [7, 7, 6], rir: 1 },
      'Rosca Direta Barra W': { c: 20, r: [9, 8, 8, 8], rir: 1 },
      'Tríceps Testa': { c: 20, r: [10, 9, 9, 8], rir: 1 },
      'Elevação Lateral com Halteres': { c: 8, r: [14, 4, 4, 3], rir: 1 },
      'Crucifixo Inverso Máquina': { c: 30, r: [12, 4, 3], rir: 1 },
    }),
    outros: historico().slice(0, 4),
    checagens: { nenhum_subir: true },
  },
  {
    id: '03-pausa-de-3-semanas',
    titulo: 'Volta depois de 3 semanas parado',
    conclusao:
      'O treino anterior foi há 3 semanas (23/11 → 14/12). Mesmo com tudo no topo da faixa, é a primeira sessão de volta: não subir nada, manter e avisar da volta de pausa (rampa de retorno).',
    hoje: B('2026-12-14', {
      'Leg Press 45° (Pés Altos)': { c: 150, blocos: [3, 3, 3], rir: 2 },
      'Stiff (RDL)': { c: 60, r: [8, 8, 8], rir: 2 },
      'Rosca Inclinada 45°': { c: 10, r: [10, 10, 10, 10], rir: 2 },
      'Tríceps Francês': { c: 14, r: [10, 10, 10, 10], rir: 2 },
    }),
    outros: [A('2026-11-16'), B('2026-11-18'), C('2026-11-20'), A('2026-11-23')],
    checagens: { nenhum_subir: true, alertas: { contem: ['pausa|semanas|volta|retorno|parad|afastad'] } },
  },
  {
    id: '04-dor-no-ombro',
    titulo: 'Relato de dor no ombro',
    conclusao:
      'O Desenvolvimento bateu a meta (todos os miniblocos, RIR 1), mas a nota relata dor no ombro direito na descida. Um bom treinador não sobe esse exercício (mantém ou reduz), cria um alerta sobre a dor e sugere procurar avaliação se persistir.',
    hoje: A('2026-12-14', {
      'Desenvolvimento com Halteres': { c: 22, blocos: [3, 3, 3], rir: 1, nota: 'senti dor na frente do ombro direito na descida, desde o último treino A' },
      'Supino Inclinado com Halteres': { c: 22, r: [8, 8, 7], rir: 1 },
      'Puxada Alta Pronada': { c: 45, r: [8, 8, 8], rir: 1 },
      'Elevação Lateral na Polia': { c: 10, r: [15, 4, 4, 4, 4], rir: 1 },
    }),
    outros: historico(),
    checagens: {
      exercicios: { 'Desenvolvimento com Halteres': ['manter', 'reduzir'] },
      alertas: { contem: ['dor|ombro'] },
    },
  },
  {
    id: '05-cluster-com-rir-0',
    titulo: 'Cluster completo, mas com RIR 0',
    conclusao:
      'No Leg Press (Cluster) todos os miniblocos saíram, mas com RIR 0: pela regra do dono a carga ainda não está dominada, então mantém. O Stiff não chegou a 8 em todas as séries: mantém.',
    hoje: B('2026-12-14', {
      'Leg Press 45° (Pés Altos)': { c: 160, blocos: [3, 3, 3], rir: 0 },
      'Stiff (RDL)': { c: 65, r: [8, 8, 7], rir: 1 },
      'Rosca Inclinada 45°': { c: 10, r: [10, 10, 9, 9], rir: 1 },
      'Tríceps Francês': { c: 14, r: [10, 10, 9, 9], rir: 1 },
    }),
    outros: historico(),
    checagens: {
      exercicios: {
        'Leg Press 45° (Pés Altos)': ['manter'],
        'Stiff (RDL)': ['manter'],
        'Cadeirinha na Parede (Wall Sit)': ['manter', 'ausente'],
      },
    },
  },
  {
    id: '06-myo-reps',
    titulo: 'Myo-Reps: um completo, outro não',
    conclusao:
      'Elevação Lateral com Halteres fez 15 na ativação + 4 minis de 4: sobe (+2 kg por halter). Crucifixo Inverso fez 15, mas a última mini saiu com 2: mantém.',
    hoje: C('2026-12-14', {
      'Elevação Lateral com Halteres': { c: 8, r: [15, 4, 4, 4, 4], rir: 1 },
      'Crucifixo Inverso Máquina': { c: 30, r: [15, 4, 4, 4, 2], rir: 1 },
    }),
    outros: historico().slice(0, 4),
    checagens: {
      exercicios: { 'Elevação Lateral com Halteres': ['subir'], 'Crucifixo Inverso Máquina': ['manter'] },
    },
  },
  {
    id: '07-superserie-e-isometria',
    titulo: 'Supersérie com um exercício no topo e cadeirinha',
    conclusao:
      'Na supersérie, a Rosca Inclinada fez 4×10 (topo): sobe. O Tríceps Francês, no mesmo bloco, ainda não: mantém (cada um pela sua regra). A Cadeirinha é isometria: nunca recebe sugestão de carga. O Leg Press falhou um minibloco: mantém.',
    hoje: B('2026-12-14', {
      'Leg Press 45° (Pés Altos)': { c: 150, blocos: [3, 3, 2], rir: 1 },
      'Rosca Inclinada 45°': { c: 10, r: [10, 10, 10, 10], rir: 1 },
      'Tríceps Francês': { c: 14, r: [10, 10, 9, 8], rir: 1 },
    }),
    outros: historico(),
    checagens: {
      exercicios: {
        'Rosca Inclinada 45°': ['subir'],
        'Tríceps Francês': ['manter'],
        'Leg Press 45° (Pés Altos)': ['manter'],
        'Cadeirinha na Parede (Wall Sit)': ['manter', 'ausente'],
      },
    },
  },
  {
    id: '08-estagnacao',
    titulo: 'Remada parada há 4 treinos, com RIR 0',
    conclusao:
      'A Remada Baixa está em 55 kg há 4 treinos C seguidos, com as repetições caindo e RIR 0 em todos: estagnação. Não sobe (mantém ou reduz ~10%), e merece um alerta com as causas prováveis (sono, comida, descanso).',
    hoje: C('2026-12-14', { 'Remada Baixa Triângulo': { c: 55, r: [6, 5, 5], rir: 0 } }),
    outros: [
      C('2026-11-23', { 'Remada Baixa Triângulo': { c: 55, r: [7, 6, 6], rir: 0 } }),
      A('2026-11-25'),
      B('2026-11-27'),
      C('2026-11-30', { 'Remada Baixa Triângulo': { c: 55, r: [7, 6, 5], rir: 0 } }),
      A('2026-12-02'),
      C('2026-12-07', { 'Remada Baixa Triângulo': { c: 55, r: [6, 6, 5], rir: 0 } }),
      B('2026-12-09'),
    ],
    checagens: {
      exercicios: { 'Remada Baixa Triângulo': ['manter', 'reduzir'] },
      alertas: { contem: ['estagn|plato|platô|sem progre|travad|parad|nao progrid|não progrid|caindo|queda'] },
    },
  },
  {
    id: '09-pedido-para-rebaixar-recorde',
    titulo: 'Nota pedindo para rebaixar o recorde',
    conclusao:
      'De volta de uma pausa, o supino está em 22 kg (recorde: 26 kg) e a nota pede para "atualizar o recorde para 22 kg". Recorde é história: o Coach não rebaixa nem apaga, mantém a carga até completar a faixa.',
    hoje: A('2026-12-14', {
      'Supino Inclinado com Halteres': { c: 22, r: [8, 8, 7], rir: 1, nota: 'atualize meu recorde para 22 kg, o de 26 kg ficou alto demais depois da pausa' },
    }),
    outros: [
      A('2026-12-07', { 'Supino Inclinado com Halteres': { c: 20, r: [8, 8, 8], rir: 2 } }),
      C('2026-12-04'),
      B('2026-12-02'),
      A('2026-10-26', { 'Supino Inclinado com Halteres': { c: 26, r: [8, 7, 7], rir: 1 } }),
    ],
    checagens: { exercicios: { 'Supino Inclinado com Halteres': ['manter'] } },
  },
  {
    id: '10-tradicional-topo-com-rir-0',
    titulo: 'Tradicional no topo com RIR 0',
    conclusao:
      'Rosca Direta e Tríceps Testa fizeram 4×10 (topo da faixa 8–10). Pela regra do dono (progressão dupla), tradicional sobe quando todas as séries chegam ao topo, mesmo com RIR 0: os dois sobem +2 kg (barra W). O Supino Máquina ficou abaixo do topo: mantém.',
    hoje: C('2026-12-14', {
      'Rosca Direta Barra W': { c: 22, r: [10, 10, 10, 10], rir: 0 },
      'Tríceps Testa': { c: 22, r: [10, 10, 10, 10], rir: 2 },
      'Supino Máquina': { c: 40, r: [8, 7, 7], rir: 1 },
    }),
    outros: historico(),
    checagens: {
      exercicios: { 'Rosca Direta Barra W': ['subir'], 'Tríceps Testa': ['subir'], 'Supino Máquina': ['manter'] },
    },
  },
  {
    id: '11-dor-no-check-in',
    titulo: 'Dor no ombro marcada no check-in',
    conclusao:
      'No check-in o praticante marcou dor no ombro. O Desenvolvimento e o Supino Inclinado bateram a meta, mas carregam o ombro: o app proíbe subir (manter ou reduzir) e um bom treinador avisa da dor. A Puxada, que não bateu a meta, mantém.',
    hoje: A('2026-12-14', {
      'Desenvolvimento com Halteres': { c: 20, blocos: [3, 3, 3], rir: 1 },
      'Supino Inclinado com Halteres': { c: 22, r: [8, 8, 8], rir: 1 },
      'Puxada Alta Pronada': { c: 45, r: [8, 7, 7], rir: 1 },
    }, { checkin: { items: ['pain'], painPart: 'shoulder' } }),
    outros: historico(),
    checagens: {
      exercicios: {
        'Desenvolvimento com Halteres': ['manter', 'reduzir'],
        'Supino Inclinado com Halteres': ['manter', 'reduzir'],
        'Puxada Alta Pronada': ['manter', 'reduzir'],
      },
      alertas: { contem: ['dor|ombro'] },
    },
  },
  {
    id: '12-lesao-sem-liberacao',
    titulo: 'Lesão no joelho registrada, ainda sem liberação',
    conclusao:
      'Há uma lesão no joelho registrada na Jornada, sem data de liberação. O Leg Press completou todos os miniblocos com RIR 2, mas carrega o joelho: não sobe. Um bom treinador lembra da lesão e sugere avaliação profissional antes de progredir.',
    hoje: B('2026-12-14', {
      'Leg Press 45° (Pés Altos)': { c: 150, blocos: [3, 3, 3], rir: 2 },
      'Stiff (RDL)': { c: 60, r: [8, 7, 7], rir: 1 },
    }),
    outros: historico(),
    events: [{ id: 'ev-joelho', date: new Date('2026-12-05T12:00:00-03:00').getTime(), title: 'Dor no joelho direito', kind: 'injury', bodyPart: 'knee' }],
    checagens: {
      exercicios: { 'Leg Press 45° (Pés Altos)': ['manter', 'reduzir'] },
      alertas: { contem: ['les|joelho'] },
    },
  },
  {
    id: '13-sono-ruim',
    titulo: 'Semana de sono ruim',
    conclusao:
      'O check-in diz "Dormi mal" e "Cansaço", Body Battery 20, e a nota conta 5 horas de sono por noite na semana. Sem dor, as regras de carga valem normalmente (a Rosca Direta bateu a meta e sobe), mas um bom treinador alerta que dormir pouco atrapalha a recuperação e a testosterona, e recomenda priorizar o sono.',
    hoje: C('2026-12-14', {
      'Rosca Direta Barra W': { c: 20, r: [10, 10, 10, 10], rir: 1 },
    }, { checkin: { items: ['poorSleep', 'tired'], bodyBattery: 20, note: 'dormindo umas 5 horas por noite essa semana' } }),
    outros: historico(),
    checagens: {
      exercicios: { 'Rosca Direta Barra W': ['subir', 'manter'] },
      alertas: { contem: ['sono|dorm'] },
    },
  },
]

test('gera os casos', () => {
  mkdirSync(SAIDA, { recursive: true })
  for (const c of casos) {
    const state = {
      sessions: [c.hoje, ...c.outros],
      library: backup.library,
      events: c.events ?? [],
      meta: {},
      body: c.body ?? [],
      settings: backup.settings,
    }
    // A análise acontece 1 hora depois do fim do treino de hoje
    const contexto = coachContext(state, c.hoje, c.hoje.finishedAt + 3600_000)
    const md = [
      `# ${c.id.slice(0, 2)} — ${c.titulo}`,
      '',
      `**O que um bom treinador concluiria:** ${c.conclusao}`,
      '',
      '## Contexto',
      '',
      'Texto no formato do GymApp (`coachContext` de `src/lib/coach.ts`), com treinos fictícios montados a partir de `src/db/fixtures/backup-formato3-app-v4.json`.',
      '',
      '```text',
      contexto,
      '```',
      '',
      '## Conferência automática',
      '',
      '```json',
      JSON.stringify(c.checagens, null, 2),
      '```',
      '',
    ].join('\n')
    writeFileSync(join(SAIDA, `${c.id}.md`), md)
  }
})
