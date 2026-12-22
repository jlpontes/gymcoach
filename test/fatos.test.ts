import { describe, expect, it } from 'vitest'
import { fatosDoContexto, motivoDoAjuste, temFatos } from '../src/fatos.ts'
import { arquivosRelevantes } from '../src/montar.ts'
import { CONHECIMENTO, sistemaPara } from '../src/sistema.ts'
import { validarSaida } from '../src/validacao.ts'
import { CONTEXTO, CONTEXTO_COM_FATOS } from './simulados.ts'

describe('fatos calculados pelo app', () => {
  it('lê nome, ações permitidas, decisão do app e observações', () => {
    expect(fatosDoContexto(CONTEXTO_COM_FATOS)).toEqual([
      {
        nome: 'Supino Inclinado com Halteres',
        permitidas: ['manter', 'reduzir'],
        app: 'subir para 22 kg (Bateu a meta da última vez)',
        observacoes: 'recorde 20 kg × 8 (recorde nunca muda); dor: dor no check-in (ombro)',
      },
      { nome: 'Puxada Alta Pronada', permitidas: ['manter', 'reduzir'], app: 'manter 40 kg (meta não batida da última vez)', observacoes: '' },
    ])
  })

  it('texto sem fatos (versão antiga do app): nenhuma restrição', () => {
    expect(temFatos(CONTEXTO)).toBe(false)
    expect(fatosDoContexto(CONTEXTO)).toEqual([])
  })

  it('o motivo do ajuste explica a razão (dor, pausa) ou a decisão do app', () => {
    const [supino, puxada] = fatosDoContexto(CONTEXTO_COM_FATOS)
    expect(motivoDoAjuste(supino!, 'subir')).toBe('Ajustado pelas regras do app (o modelo sugeriu "subir"): dor: dor no check-in (ombro).')
    expect(motivoDoAjuste(puxada!, 'subir')).toBe(
      'Ajustado pelas regras do app (o modelo sugeriu "subir"): decisão do app: manter 40 kg (meta não batida da última vez).',
    )
  })
})

describe('validarSaida com os fatos do app', () => {
  const resposta = (acaoSupino: string, extras: object[] = [{ nome: 'Puxada Alta Pronada', acao: 'manter', motivo: 'ok' }]) => ({
    resumo: 'r',
    exercicios: [{ nome: 'Supino Inclinado com Halteres', acao: acaoSupino, motivo: 'suba 2 kg' }, ...extras],
    alertas: [],
  })

  it('ação que o app não permite é erro (o modelo tenta de novo)', () => {
    const r = validarSaida(resposta('subir'), CONTEXTO_COM_FATOS)
    expect(r.ok).toBe(false)
    expect(!r.ok && r.erros[0]).toContain('"Supino Inclinado com Halteres": a ação "subir" não é permitida pelos fatos do app (permitidas: manter, reduzir)')
  })

  it('com corrigir, o código troca pela ação do app, explica no motivo e registra o ajuste', () => {
    const r = validarSaida(resposta('subir'), CONTEXTO_COM_FATOS, { corrigir: true })
    expect(r.ok && r.valor.exercicios[0]).toEqual({
      nome: 'Supino Inclinado com Halteres',
      acao: 'manter',
      motivo: 'Ajustado pelas regras do app (o modelo sugeriu "subir"): dor: dor no check-in (ombro).',
    })
    expect(r.ok && r.ajustes).toEqual(['Supino Inclinado com Halteres: "subir" trocado por "manter"'])
  })

  it('exercício esquecido entra com a decisão do app, na ordem do app', () => {
    const r = validarSaida({ resumo: 'r', exercicios: [{ nome: 'Puxada Alta Pronada', acao: 'manter', motivo: 'ok' }], alertas: [] }, CONTEXTO_COM_FATOS)
    expect(r.ok && r.valor.exercicios.map((e) => [e.nome, e.acao])).toEqual([
      ['Supino Inclinado com Halteres', 'manter'],
      ['Puxada Alta Pronada', 'manter'],
    ])
    expect(r.ok && r.valor.exercicios[0]!.motivo).toBe('Decisão do app: subir para 22 kg (Bateu a meta da última vez).')
  })

  it('ação permitida passa sem ajuste', () => {
    const r = validarSaida(resposta('reduzir'), CONTEXTO_COM_FATOS)
    expect(r.ok && r.ajustes).toBeUndefined()
  })
})

describe('base de conhecimento por análise', () => {
  const nomes = (contexto?: string) => arquivosRelevantes(CONHECIMENTO, contexto).map((a) => a.nome)

  it('texto antigo, sem fatos: vai a base inteira da análise de treino (sem os arquivos só dos tipos novos)', () => {
    expect(nomes(CONTEXTO)).toEqual(CONHECIMENTO.map((a) => a.nome).filter((n) => n !== 'composicao-corporal.md'))
  })

  it('com fatos: só o que interessa (sem cluster, myo-reps nem pausa aqui; supersérie e dor sim)', () => {
    const n = nomes(CONTEXTO_COM_FATOS)
    expect(n).toEqual(expect.arrayContaining(['00-regras-do-dono.md', 'progressao-dupla.md', 'rir.md', 'volume-semanal.md', 'testosterona.md', 'superseries.md', 'dor-e-lesao.md']))
    expect(n).not.toContain('cluster-sets.md')
    expect(n).not.toContain('myo-reps.md')
    expect(n).not.toContain('volta-de-pausa.md')
  })

  it('o prompt do Worker para esse texto fica menor que o completo', () => {
    expect(sistemaPara(CONTEXTO_COM_FATOS).length).toBeLessThan(sistemaPara(CONTEXTO).length)
  })
})
