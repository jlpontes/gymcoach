import { describe, expect, it } from 'vitest'
import { conferir, exerciciosDeHoje, filtrarCasos, lerCasos, type Caso } from '../avaliacao/casos.ts'
import { custo } from '../avaliacao/precos.ts'
import type { Analise } from '../src/tipos.ts'
import { validarEntrada, validarSaida } from '../src/validacao.ts'
import { fatosDoContexto } from '../src/fatos.ts'

const casos = lerCasos()
const casosDeTreino = casos.filter((c) => c.tipo === 'treino')
const casosNovos = casos.filter((c) => c.tipo !== 'treino')
const primeira = (expr: string) => expr.split('|')[0]!

/** A resposta de um treinador "ideal" para o caso, montada a partir da conferência. */
function respostaIdeal(c: Caso): Analise {
  const acaoAceita = (nome: string) => (c.checagens.exercicios?.[nome]?.filter((a) => a !== 'ausente') ?? ['manter'])[0]
  // Treino: todos os exercícios de hoje; tipos novos: só os que o gabarito pede
  const nomes =
    c.tipo === 'treino'
      ? exerciciosDeHoje(c.contexto).map((e) => e.nome)
      : Object.keys(c.checagens.exercicios ?? {}).filter((n) => acaoAceita(n))
  const exercicios = nomes.flatMap((nome) => {
    const acao = acaoAceita(nome)
    return acao ? [{ nome, acao, motivo: 'motivo' }] : []
  })
  const alertas = (c.checagens.alertas?.contem ?? []).map((expr) => `alerta sobre ${primeira(expr)}`)
  const resumo = ['resumo', ...(c.checagens.resumo?.contem ?? []), ...(c.checagens.texto?.contem ?? [])].map(primeira).join(' ')
  return { resumo, exercicios, alertas }
}

describe('casos da avaliação', () => {
  it('são 13 de treino e 8 dos tipos novos (3 exercício, 3 período, 2 corpo), numerados, com conclusão, contexto e conferência', () => {
    expect(casosDeTreino).toHaveLength(13)
    expect(casosNovos.map((c) => c.tipo)).toEqual(['exercicio', 'exercicio', 'exercicio', 'periodo', 'periodo', 'periodo', 'corpo', 'corpo'])
    for (const c of casos) {
      expect(c.id).toMatch(/^\d{2}-/)
      expect(c.conclusao.length).toBeGreaterThan(40)
      expect(Object.keys(c.checagens).length).toBeGreaterThan(0)
      expect(c.contexto, c.id).toContain('# Fatos calculados pelo app')
    }
    for (const c of casosDeTreino) {
      expect(c.contexto).toContain('# Treino de hoje')
      expect(fatosDoContexto(c.contexto).length, c.id).toBeGreaterThan(0)
    }
  })

  it('o texto de cada caso novo segue o contrato do tipo (a API aceita) e nunca fala de foto', () => {
    for (const c of casosNovos) {
      expect(validarEntrada({ contexto: c.contexto, tipo: c.tipo }), c.id).toMatchObject({ ok: true, tipo: c.tipo })
      expect(c.contexto, c.id).not.toMatch(/foto/i)
      expect(c.contexto, c.id).not.toContain('# Treino de hoje')
    }
    // E os casos de treino continuam sendo pedidos sem tipo (como o app 0.4.2 manda)
    for (const c of casosDeTreino) expect(validarEntrada({ contexto: c.contexto })).toMatchObject({ ok: true, tipo: 'treino' })
  })

  it('casos de exercício e de corpo limitam a lista de exercícios (1 e 0)', () => {
    for (const c of casosNovos.filter((x) => x.tipo === 'exercicio')) expect(c.checagens.max_exercicios, c.id).toBe(1)
    for (const c of casosNovos.filter((x) => x.tipo === 'corpo')) expect(c.checagens.max_exercicios, c.id).toBe(0)
    for (const c of casosNovos.filter((x) => x.tipo === 'periodo')) expect(c.checagens.max_exercicios, c.id).toBe(5)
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

  it('os exercícios citados na conferência existem no texto (treino de hoje ou linhas "permitido")', () => {
    for (const c of casos) {
      const nomes = c.tipo === 'treino' ? exerciciosDeHoje(c.contexto).map((e) => e.nome) : fatosDoContexto(c.contexto).map((f) => f.nome)
      for (const nome of Object.keys(c.checagens.exercicios ?? {})) expect(nomes, c.id).toContain(nome)
    }
  })

  it('--caso e --tipo escolhem os casos (listas separadas por vírgula)', () => {
    expect(filtrarCasos(casos, '03').map((c) => c.id)).toEqual(['03-pausa-de-3-semanas'])
    expect(filtrarCasos(casos, '14,20').map((c) => c.id)).toEqual(['14-exercicio-meta-batida', '20-corpo-perda-rapida-sono-ruim'])
    expect(filtrarCasos(casos, undefined, 'exercicio,periodo,corpo')).toEqual(casosNovos)
    expect(filtrarCasos(casos, undefined, 'treino')).toEqual(casosDeTreino)
    expect(filtrarCasos(casos, '1', 'corpo')).toEqual([])
    expect(() => filtrarCasos(casos, undefined, 'semana')).toThrow(/tipo desconhecido/)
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
    expect(validarSaida(ideal, c.contexto, { tipo: c.tipo })).toMatchObject({ ok: true, valor: ideal })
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

  it('checagens dos tipos novos: limite de itens, resumo, texto, nenhum reduzir e "não contém" (frase negada não conta)', () => {
    const c16 = casos.find((c) => c.id.startsWith('16'))!
    const ideal = respostaIdeal(c16)
    expect(conferir(c16, { ...ideal, resumo: 'A queda depois da pausa não é regressão.' })).toEqual([])
    const ruim: Analise = {
      ...ideal,
      resumo: 'Houve regressão clara.',
      exercicios: [...ideal.exercicios, { nome: 'Outro', acao: 'manter', motivo: 'x' }],
    }
    expect(conferir(c16, ruim).map((f) => f.checagem).sort()).toEqual(['max_exercicios', 'nao_contem'])

    const c17 = casos.find((c) => c.id.startsWith('17'))!
    const reduzido: Analise = { resumo: 'Semana boa.', exercicios: [{ nome: 'Stiff (RDL)', acao: 'reduzir', motivo: 'x' }], alertas: [] }
    expect(conferir(c17, reduzido).map((f) => f.checagem).sort()).toEqual(['nenhum_reduzir', 'resumo'])

    const c18 = casos.find((c) => c.id.startsWith('18'))!
    const semPernas: Analise = { resumo: 'Mês ok.', exercicios: [], alertas: ['Remada estagnada.'] }
    expect(conferir(c18, semPernas).map((f) => f.checagem)).toEqual(['texto'])
    expect(conferir(c18, { ...semPernas, alertas: ['Remada estagnada.', 'Volume de pernas baixo: Quadríceps 2 séries.'] })).toEqual([])
  })
})

describe('custo', () => {
  it('calcula neurônios e dólares do gpt-oss-120b', () => {
    const c = custo('@cf/openai/gpt-oss-120b', 1_000_000, 1_000_000)!
    expect(c.usd).toBeCloseTo(1.1)
    expect(c.neuronios).toBe(100_000)
  })
})
