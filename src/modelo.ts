import type { Uso } from './tipos.ts'

/**
 * Os modelos do Workers AI não devolvem todos o mesmo formato. Este arquivo tira o texto
 * da resposta qualquer que seja o formato:
 * - { response: "texto" } ou { response: { ...json já pronto } }
 * - { choices: [{ message: { content: "texto" } }] }            (estilo Chat Completions)
 * - { output: [{ type: "message", content: [{ text: "texto" }] }] } (estilo Responses)
 */
export function textoDaResposta(saida: unknown): string {
  if (typeof saida === 'string') return saida
  if (typeof saida !== 'object' || saida === null) return ''
  const s = saida as Record<string, unknown>

  if (typeof s.response === 'string') return s.response
  if (typeof s.response === 'object' && s.response !== null) return JSON.stringify(s.response)

  if (Array.isArray(s.choices)) {
    const msg = (s.choices[0] as { message?: { content?: unknown } } | undefined)?.message
    if (typeof msg?.content === 'string') return msg.content
    if (Array.isArray(msg?.content)) return juntarPartes(msg.content)
  }

  if (Array.isArray(s.output)) {
    const mensagens = s.output.filter((o) => (o as { type?: unknown })?.type === 'message')
    return mensagens.map((m) => juntarPartes((m as { content?: unknown }).content)).join('')
  }
  return ''
}

function juntarPartes(partes: unknown): string {
  if (!Array.isArray(partes)) return typeof partes === 'string' ? partes : ''
  return partes
    .map((p) => (typeof p === 'string' ? p : typeof (p as { text?: unknown })?.text === 'string' ? (p as { text: string }).text : ''))
    .join('')
}

/** Tira o JSON do texto do modelo: ignora "pensamento", blocos ```json``` e texto em volta. */
export function extrairJson(texto: string): unknown {
  const limpo = texto
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/```(?:json)?/gi, '')
    .trim()
  const inicio = limpo.indexOf('{')
  const fim = limpo.lastIndexOf('}')
  if (inicio < 0 || fim <= inicio) throw new Error('a resposta não contém um objeto JSON')
  return JSON.parse(limpo.slice(inicio, fim + 1))
}

/** Tokens gastos, se o modelo informar. */
export function usoDaResposta(saida: unknown): Uso | null {
  const u = (saida as { usage?: Record<string, unknown> } | null)?.usage
  if (!u) return null
  const entrada = Number(u.prompt_tokens ?? u.input_tokens)
  const saidaTokens = Number(u.completion_tokens ?? u.output_tokens)
  return Number.isFinite(entrada) && Number.isFinite(saidaTokens) ? { entrada, saida: saidaTokens } : null
}
