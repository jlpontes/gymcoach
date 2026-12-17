import { describe, expect, it } from 'vitest'
import { extrairJson, textoDaResposta, usoDaResposta } from '../src/modelo.ts'

describe('textoDaResposta', () => {
  it.each([
    ['texto puro', 'oi', 'oi'],
    ['{ response: texto }', { response: 'oi' }, 'oi'],
    ['{ response: objeto }', { response: { a: 1 } }, '{"a":1}'],
    ['Chat Completions', { choices: [{ message: { content: 'oi' } }] }, 'oi'],
    ['Chat Completions em partes', { choices: [{ message: { content: [{ type: 'text', text: 'o' }, { type: 'text', text: 'i' }] } }] }, 'oi'],
    [
      'Responses (ignora o raciocínio)',
      { output: [{ type: 'reasoning', content: [{ text: 'pensando' }] }, { type: 'message', content: [{ type: 'output_text', text: 'oi' }] }] },
      'oi',
    ],
    ['nada', null, ''],
  ])('%s', (_n, saida, esperado) => {
    expect(textoDaResposta(saida)).toBe(esperado)
  })
})

describe('extrairJson', () => {
  it('ignora pensamento, bloco de código e texto em volta', () => {
    expect(extrairJson('<think>hmm {x}</think>Claro!\n```json\n{"a": {"b": 1}}\n```\nAbraço')).toEqual({ a: { b: 1 } })
  })
  it('sem JSON: erro', () => {
    expect(() => extrairJson('nada aqui')).toThrow()
  })
})

describe('usoDaResposta', () => {
  it('lê os dois formatos de contagem de tokens', () => {
    expect(usoDaResposta({ usage: { prompt_tokens: 10, completion_tokens: 5 } })).toEqual({ entrada: 10, saida: 5 })
    expect(usoDaResposta({ usage: { input_tokens: 7, output_tokens: 3 } })).toEqual({ entrada: 7, saida: 3 })
    expect(usoDaResposta({})).toBeNull()
  })
})
