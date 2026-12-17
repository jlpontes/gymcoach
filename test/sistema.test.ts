import { describe, expect, it } from 'vitest'
import { arquivosDeConhecimento, sistemaDoDisco } from '../avaliacao/sistema-do-disco.ts'
import { CONHECIMENTO, SISTEMA } from '../src/sistema.ts'

describe('prompt de sistema', () => {
  it('o Worker embute todos os arquivos de conhecimento/ (nenhum esquecido)', () => {
    expect(CONHECIMENTO.map((a) => a.nome).sort()).toEqual(arquivosDeConhecimento().map((a) => a.nome).sort())
  })

  it('o Worker e a avaliação mandam exatamente o mesmo texto ao modelo', () => {
    expect(SISTEMA).toBe(sistemaDoDisco())
  })

  it.each([
    ['progressão dupla', /progressão dupla/i],
    ['RIR', /RIR/],
    ['volume semanal', /volume semanal/i],
    ['cluster sets', /cluster/i],
    ['myo-reps', /myo-reps/i],
    ['superséries', /supersérie/i],
    ['volta de pausa', /volta de pausa/i],
    ['testosterona', /testosterona/i],
    ['regra do recorde', /nunca.{0,40}rebaix/i],
    ['incrementos do dono', /\+2,5 kg/],
    ['formato JSON da resposta', /"exercicios"/],
  ])('fala de %s', (_nome, padrao) => {
    expect(SISTEMA).toMatch(padrao)
  })

  it('cabe folgado na janela do modelo (~4 caracteres por token)', () => {
    expect(SISTEMA.length / 4).toBeLessThan(8000)
  })
})
