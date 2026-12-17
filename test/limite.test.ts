import { describe, expect, it } from 'vitest'
import { consumir, devolver, diaEmBrasilia, segundosAteMeiaNoiteUtc, segundosAteVirarODia } from '../src/limite.ts'
import { armazemEmMemoria } from './simulados.ts'

describe('dia de Brasília', () => {
  it('vira à meia-noite de Brasília (3h UTC)', () => {
    expect(diaEmBrasilia(Date.UTC(2026, 11, 18, 2, 59))).toBe('2026-12-17')
    expect(diaEmBrasilia(Date.UTC(2026, 11, 18, 3, 0))).toBe('2026-12-18')
  })
  it('conta os segundos até a meia-noite', () => {
    expect(segundosAteVirarODia(Date.UTC(2026, 11, 18, 2, 59))).toBe(60)
    expect(segundosAteVirarODia(Date.UTC(2026, 11, 18, 3, 0))).toBe(24 * 3600)
  })
})

describe('consumir', () => {
  it('conta até o limite e recomeça no dia seguinte', async () => {
    const a = armazemEmMemoria()
    expect(await consumir(a, '2026-12-17', 2)).toEqual({ permitido: true, usadas: 1, limite: 2 })
    expect(await consumir(a, '2026-12-17', 2)).toEqual({ permitido: true, usadas: 2, limite: 2 })
    expect(await consumir(a, '2026-12-17', 2)).toEqual({ permitido: false, usadas: 2, limite: 2 })
    expect(await consumir(a, '2026-12-18', 2)).toEqual({ permitido: true, usadas: 1, limite: 2 })
  })
})

describe('devolver', () => {
  it('desconta uma análise do dia, sem ficar negativo nem mexer em outro dia', async () => {
    const a = armazemEmMemoria()
    await consumir(a, '2026-12-17', 2)
    await consumir(a, '2026-12-17', 2)
    await devolver(a, '2026-12-17')
    expect(await consumir(a, '2026-12-17', 2)).toEqual({ permitido: true, usadas: 2, limite: 2 })
    await devolver(a, '2026-12-16')
    expect((await consumir(a, '2026-12-17', 2)).permitido).toBe(false)
    const vazio = armazemEmMemoria()
    await devolver(vazio, '2026-12-17')
    expect(await vazio.get('contagem')).toBeUndefined()
  })
})

describe('cota do Workers AI', () => {
  it('volta à meia-noite UTC (21h em Brasília)', () => {
    expect(segundosAteMeiaNoiteUtc(Date.UTC(2026, 11, 17, 23, 59))).toBe(60)
    expect(segundosAteMeiaNoiteUtc(Date.UTC(2026, 11, 18, 0, 0))).toBe(24 * 3600)
  })
})
