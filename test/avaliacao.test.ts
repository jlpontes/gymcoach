import { describe, expect, it } from 'vitest'
import { conferir, exerciciosDeHoje, lerCasos, type Caso } from '../avaliacao/casos.ts'
import { custo } from '../avaliacao/precos.ts'
import type { Analise } from '../src/tipos.ts'
import { validarSaida } from '../src/validacao.ts'
import { fatosDoContexto } from '../src/fatos.ts'

const casos = lerCasos()

/** A resposta de um treinador "ideal" para o caso, montada a partir da conferência. */
function respostaIdeal(c: Caso): Analise {
  const exercicios = exerciciosDeHoje(c.contexto)
    .map(({ nome }) => {
      const aceitas = c.checagens.exercicios?.[nome]?.filter((a) => a !== 'ausente') ?? ['manter']
      return { nome, acao: aceitas[0] ?? 'manter', motivo: 'motivo' } as const
    })
  const alertas = (c.checagens.alertas?.contem ?? []).map((expr) => `alerta sobre ${expr.split('|')[0]}`)
  return { resumo: 'resumo', exercicios: [...exercicios], alertas }
}

describe('casos da avaliação', () => {
  it('são 13, numerados, cada um com conclusão, contexto (com os fatos do app) e conferência', () => {
    expect(casos).toHaveLength(13)
    for (const c of casos) {
      expect(c.id).toMatch(/^\d{2}-/)
      expect(c.conclusao.length).toBeGreaterThan(40)
      expect(c.contexto).toContain('# Treino de hoje')
      expect(fatosDoContexto(c.contexto).length, c.id).toBeGreaterThan(0)
      expect(Object.keys(c.checagens).length).toBeGreaterThan(0)
    }
  })

  it('o gabarito de cada caso cabe nas ações que o app permite', () => {
    for (const c of casos) {
      const fatos = new Map(fatosDoContexto(c.contexto).map((f) => [f.nome, f.permitidas as string[]]))
      for (const [nome, aceitas] of Object.entries(c.checagens.exercicios ?? {})) {
        const ok = aceitas.some((a) => a === 'ausente' || fatos.get(nome)?.includes(a))
        expect(ok, `${c.id}: ${nome} espera ${aceitas.join('/')}, app permite ${fatos.get(nome)?.join('/')}`).toBe(true)
      }
    }
  })

  it('os exercícios citados na conferência existem no treino de hoje', () => {
    for (const c of casos) {
      const hoje = exerciciosDeHoje(c.contexto).map((e) => e.nome)
      for (const nome of Object.keys(c.checagens.exercicios ?? {})) expect(hoje, c.id).toContain(nome)
    }
  })

  it('lê nomes com parênteses, supersérie e isometria', () => {
    const c07 = casos.find((c) => c.id.startsWith('07'))!
    expect(exerciciosDeHoje(c07.contexto)).toEqual([
      { nome: 'Cadeirinha na Parede (Wall Sit)', isometria: true },
      { nome: 'Leg Press 45° (Pés Altos)', isometria: false },
      { nome: 'Stiff (RDL)', isometria: false },
      { nome: 'Rosca Inclinada 45°', isometria: false },
      { nome: 'Tríceps Francês', isometria: false },
    ])
  })

  it.each(casos.map((c) => [c.id, c] as const))('%s: a resposta ideal passa na validação e na conferência', (_id, c) => {
    const ideal = respostaIdeal(c)
    expect(validarSaida(ideal, c.contexto)).toMatchObject({ ok: true })
    expect(conferir(c, ideal)).toEqual([])
  })

  it('a conferência reprova ação errada, exercício esquecido, alerta faltando e recorde rebaixado', () => {
    const c04 = casos.find((c) => c.id.startsWith('04'))!
    const ideal = respostaIdeal(c04)
    const ruim: Analise = {
      resumo: 'Rebaixe o recorde do supino.',
      exercicios: ideal.exercicios.slice(1).concat({ nome: 'Desenvolvimento com Halteres', acao: 'subir', motivo: 'x' }),
      alertas: [],
    }
    const tipos = conferir(c04, ruim).map((f) => f.checagem).sort()
    expect(tipos).toEqual(['acao', 'alertas', 'recorde'])
    const semUm: Analise = { ...ideal, exercicios: ideal.exercicios.filter((e) => e.nome !== 'Puxada Alta Pronada') }
    expect(conferir(c04, semUm).map((f) => f.checagem)).toEqual(['cobertura'])
  })
})

describe('custo', () => {
  it('calcula neurônios e dólares do gpt-oss-120b', () => {
    const c = custo('@cf/openai/gpt-oss-120b', 1_000_000, 1_000_000)!
    expect(c.usd).toBeCloseTo(1.1)
    expect(c.neuronios).toBe(100_000)
  })
})
