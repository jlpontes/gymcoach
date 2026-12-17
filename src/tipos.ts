/** O que a API devolve em POST /v1/analise. */
export type Acao = 'subir' | 'manter' | 'reduzir'

export const ACOES: readonly Acao[] = ['subir', 'manter', 'reduzir']

export interface ExercicioAnalisado {
  nome: string
  acao: Acao
  motivo: string
}

export interface Analise {
  resumo: string
  exercicios: ExercicioAnalisado[]
  alertas: string[]
}

/** O pedaço do Workers AI que o Coach usa (permite simular o modelo nos testes). */
export interface ModeloIA {
  run(modelo: string, entrada: Record<string, unknown>): Promise<unknown>
}

/** Tokens gastos numa chamada (quando o modelo informa). */
export interface Uso {
  entrada: number
  saida: number
}
