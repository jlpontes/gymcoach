import { describe, expect, it } from 'vitest'
import { nomeCanonico, nomesDeExercicios, normalizar, propoeRebaixarRecorde, validarEntrada, validarSaida } from '../src/validacao.ts'
import { ANALISE_BOA, CONTEXTO } from './simulados.ts'

describe('validarEntrada', () => {
  it('aceita { contexto } e tira espaços das pontas; sem tipo = análise de treino', () => {
    expect(validarEntrada({ contexto: `  ${CONTEXTO}  ` })).toEqual({ ok: true, contexto: CONTEXTO, tipo: 'treino' })
    expect(validarEntrada({ contexto: CONTEXTO, tipo: 'treino' })).toEqual({ ok: true, contexto: CONTEXTO, tipo: 'treino' })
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
    expect(r.ok && r.valor.exercicios).toEqual([{ nome: 'Puxada Alta Pronada', acao: 'manter', motivo: 'ok' }])
  })

  it('devolve o nome limpo mesmo se o modelo copiar o marcador de supersérie ou a prescrição', () => {
    const r = validarSaida(
      {
        ...ANALISE_BOA,
        exercicios: [
          { nome: '[Supersérie A] Supino Inclinado com Halteres', acao: 'subir', motivo: 'ok' },
          { nome: 'Puxada Alta Pronada (3× 6-8)', acao: 'manter', motivo: 'ok' },
        ],
      },
      CONTEXTO,
    )
    expect(r.ok && r.valor.exercicios.map((e) => e.nome)).toEqual(['Supino Inclinado com Halteres', 'Puxada Alta Pronada'])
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

describe('nomes dos exercícios', () => {
  const texto = [
    '- Cadeirinha na Parede (Wall Sit) (2× 40s): 40s, 40s',
    '- Leg Press 45° (Pés Altos) (3× (3+3+3) · micro 15s): 160kg×9 (3/3 blocos) · RIR 0',
    '- [Supersérie B] Tríceps Francês (4× 8-10): 14kg×10 · RIR 1',
    '- [Supersérie B] Tríceps Francês (4× 8-10): 14kg×9 · RIR 1',
  ].join('\n')
  const nomes = nomesDeExercicios(texto)

  it('lê os nomes do texto do GymApp, com parênteses que fazem parte do nome', () => {
    expect(nomes).toEqual(['Cadeirinha na Parede (Wall Sit)', 'Leg Press 45° (Pés Altos)', 'Tríceps Francês'])
  })
  it('reconhece o nome com prescrição, marcador ou outra caixa, e recusa nome inventado', () => {
    expect(nomeCanonico('Leg Press 45° (Pés Altos) (3× (3+3+3) · micro 15s)', nomes)).toBe('Leg Press 45° (Pés Altos)')
    expect(nomeCanonico('[Supersérie B] triceps frances', nomes)).toBe('Tríceps Francês')
    expect(nomeCanonico('Cadeirinha na Parede (Wall Sit)', nomes)).toBe('Cadeirinha na Parede (Wall Sit)')
    expect(nomeCanonico('Leg Press', nomes)).toBeNull()
    expect(nomeCanonico('Agachamento', nomes)).toBeNull()
  })
})
