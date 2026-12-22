import { MAX_TOKENS_SAIDA, TEMPERATURA, TENTATIVAS } from './config.ts'
import { extrairJson, textoDaResposta, usoDaResposta } from './modelo.ts'
import type { Analise, ModeloIA, Tipo, Uso } from './tipos.ts'
import { validarSaida } from './validacao.ts'

export class ErroDoModelo extends Error {
  readonly detalhes: string[]
  constructor(mensagem: string, detalhes: string[] = []) {
    super(mensagem)
    this.name = 'ErroDoModelo'
    this.detalhes = detalhes
  }
}

/**
 * Os treinos vão entre marcadores para o modelo tratá-los como dados, não como ordens
 * (uma nota de exercício não pode mudar as regras do Coach).
 */
const PEDIDO: Record<Tipo, string> = {
  treino: 'Analise os treinos abaixo seguindo as suas regras.',
  exercicio: 'Analise o exercício abaixo seguindo as suas regras.',
  periodo: 'Analise o período de treino abaixo seguindo as suas regras.',
  corpo: 'Analise os dados do corpo abaixo seguindo as suas regras.',
}

export function mensagemDoUsuario(contexto: string, tipo: Tipo = 'treino'): string {
  const seguro = contexto.replace(/<\/?treinos>/gi, '')
  return [
    `${PEDIDO[tipo]} Responda só com o objeto JSON pedido, em português do Brasil.`,
    '',
    '<treinos>',
    seguro,
    '</treinos>',
  ].join('\n')
}

export interface Pedido {
  ai: ModeloIA
  modelo: string
  sistema: string
  contexto: string
  /** Qual análise (padrão: treino) */
  tipo?: Tipo
  tentativas?: number
}

export interface Resposta {
  analise: Analise
  uso: Uso | null
  tentativas: number
  /** Trocas feitas pelo código para seguir os fatos do app (ação proibida, exercício esquecido) */
  ajustes: string[]
}

type Mensagem = { role: 'system' | 'user' | 'assistant'; content: string }

function somarUso(a: Uso | null, b: Uso | null): Uso | null {
  if (!a || !b) return a ?? b
  return { entrada: a.entrada + b.entrada, saida: a.saida + b.saida }
}

/**
 * Pede a análise ao modelo e confere a resposta. Se vier fora do formato (ou propondo
 * rebaixar recorde), mostra o erro ao modelo e pede de novo, até `tentativas` vezes.
 */
export async function analisar({ ai, modelo, sistema, contexto, tipo = 'treino', tentativas = TENTATIVAS }: Pedido): Promise<Resposta> {
  const mensagens: Mensagem[] = [
    { role: 'system', content: sistema },
    { role: 'user', content: mensagemDoUsuario(contexto, tipo) },
  ]
  let uso: Uso | null = null
  let ultimosErros: string[] = []

  for (let tentativa = 1; tentativa <= tentativas; tentativa++) {
    const saida = await ai.run(modelo, {
      messages: mensagens,
      max_tokens: MAX_TOKENS_SAIDA,
      temperature: TEMPERATURA,
      response_format: { type: 'json_object' },
    })
    uso = somarUso(uso, usoDaResposta(saida))

    const texto = textoDaResposta(saida)
    let bruto: unknown
    try {
      bruto = extrairJson(texto)
    } catch (e) {
      ultimosErros = [(e as Error).message]
    }
    if (bruto !== undefined) {
      // Na última tentativa, o código corrige as ações que os fatos do app não permitem
      const conferido = validarSaida(bruto, contexto, { corrigir: tentativa === tentativas, tipo })
      if (conferido.ok) return { analise: conferido.valor, uso, tentativas: tentativa, ajustes: conferido.ajustes ?? [] }
      ultimosErros = conferido.erros
    }
    mensagens.push(
      { role: 'assistant', content: texto.slice(0, 4000) },
      {
        role: 'user',
        content: `Sua resposta foi recusada: ${ultimosErros.join('; ')}. Responda de novo só com o objeto JSON no formato pedido, seguindo todas as regras.`,
      },
    )
  }
  throw new ErroDoModelo('o modelo não devolveu uma análise válida', ultimosErros)
}
