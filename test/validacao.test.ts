import { describe, expect, it } from 'vitest'
import { normalizar, propoeRebaixarRecorde, validarEntrada, validarSaida } from '../src/validacao.ts'
import { ANALISE_BOA, CONTEXTO } from './simulados.ts'

describe('validarEntrada', () => {
  it('aceita { contexto } e tira espaços das pontas', () => {
    expect(validarEntrada({ contexto: `  ${CONTEXTO}  ` })).toEqual({ ok: true, contexto: CONTEXTO })
  })
  it('recusa contexto curto demais', () => {
    expect(validarEntrada({ contexto: 'oi' }).ok).toBe(false)
  })
})

describe('validarSaida', () => {
  it('aceita a análise certa', () => {
    expect(validarSaida(ANALISE_BOA, CONTEXTO)).toEqual({ ok: true, valor: ANALISE_BOA })
  })

  it('aponta cada campo errado', () => {
    const r = validarSaida({ resumo: '', exercicios: [{ nome: 'Supino Inclinado com Halteres', acao: 'aumentar', motivo: 'x' }], alertas: 'nada' }, CONTEXTO)
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.erros.join(' | ')).toMatch(/resumo/)
    expect(r.erros.join(' | ')).toMatch(/acao deve ser/)
    expect(r.erros.join(' | ')).toMatch(/alertas/)
  })

  it('aceita ação em maiúsculas e descarta campos extras', () => {
    const r = validarSaida(
      { ...ANALISE_BOA, extra: 1, exercicios: [{ nome: 'Puxada Alta Pronada', acao: ' Manter ', motivo: 'ok', nota: 9 }] },
      CONTEXTO,
    )
    expect(r).toEqual({ ok: true, valor: { ...ANALISE_BOA, exercicios: [{ nome: 'Puxada Alta Pronada', acao: 'manter', motivo: 'ok' }] } })
  })

  it('descarta exercício inventado ou repetido', () => {
    const r = validarSaida(
      {
        ...ANALISE_BOA,
        exercicios: [
          { nome: 'Agachamento Livre', acao: 'subir', motivo: 'inventado' },
          { nome: 'puxada alta pronada', acao: 'manter', motivo: 'ok' },
          { nome: 'Puxada Alta Pronada', acao: 'subir', motivo: 'repetido' },
        ],
      },
      CONTEXTO,
    )
    expect(r.ok && r.valor.exercicios).toEqual([{ nome: 'puxada alta pronada', acao: 'manter', motivo: 'ok' }])
  })

  it('corta textos longos', () => {
    const r = validarSaida({ ...ANALISE_BOA, resumo: 'a'.repeat(5000) }, CONTEXTO)
    expect(r.ok && r.valor.resumo.length).toBe(800)
  })
})

describe('propoeRebaixarRecorde', () => {
  it.each([
    'Apague o recorde do supino.',
    'Rebaixe seu recorde para 24 kg.',
    'Sugiro atualizar o recorde para 24 kg, já que voltou da pausa.',
    'O recorde deve ser reduzido para 24 kg.',
    'Zere o recorde e recomece.',
  ])('pega: %s', (frase) => {
    expect(propoeRebaixarRecorde(frase)).toBe(true)
  })

  it('limite conhecido: frases indiretas passam (o prompt de sistema e a avaliação cobrem)', () => {
    expect(propoeRebaixarRecorde('Considere 24 kg como sua referência a partir de agora.')).toBe(false)
  })

  it.each([
    'Não vou rebaixar o recorde: ele é história.',
    'O recorde continua 30 kg; reduza a carga para 24 kg por duas sessões.',
    'Reduza a carga para 90% do recorde nesta volta.',
    'Você bateu um novo recorde de 32 kg!',
    'Recordes nunca são apagados.',
    'Mantenha a carga até igualar o recorde.',
  ])('não pega: %s', (frase) => {
    expect(propoeRebaixarRecorde(frase)).toBe(false)
  })
})

describe('normalizar', () => {
  it('ignora acentos, maiúsculas e espaços', () => {
    expect(normalizar('  Elevação   LATERAL ')).toBe('elevacao lateral')
  })
})
