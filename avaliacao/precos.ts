/**
 * Preços do Workers AI (https://developers.cloudflare.com/workers-ai/platform/pricing/, página de 14/12/2026).
 * Neurônio: unidade de cobrança. 10 mil por dia grátis; depois, US$ 0,011 por mil (plano pago).
 */
export interface Preco {
  usdPorMilhaoEntrada: number
  usdPorMilhaoSaida: number
  neuroniosPorMilhaoEntrada: number
  neuroniosPorMilhaoSaida: number
  observacao?: string
}

export const PRECOS: Record<string, Preco> = {
  '@cf/openai/gpt-oss-120b': { usdPorMilhaoEntrada: 0.35, usdPorMilhaoSaida: 0.75, neuroniosPorMilhaoEntrada: 31_818, neuroniosPorMilhaoSaida: 68_182 },
  '@cf/openai/gpt-oss-20b': { usdPorMilhaoEntrada: 0.2, usdPorMilhaoSaida: 0.3, neuroniosPorMilhaoEntrada: 18_182, neuroniosPorMilhaoSaida: 27_273 },
  '@cf/qwen/qwen3-30b-a3b-fp8': {
    usdPorMilhaoEntrada: 0.051,
    usdPorMilhaoSaida: 0.335,
    neuroniosPorMilhaoEntrada: 4_625,
    neuroniosPorMilhaoSaida: 30_475,
    observacao: 'marcado como obsoleto pela Cloudflare em 20/11/2026',
  },
}

export const NEURONIOS_GRATIS_POR_DIA = 10_000
export const USD_POR_MIL_NEURONIOS = 0.011

export function custo(modelo: string, entrada: number, saida: number) {
  const p = PRECOS[modelo]
  if (!p) return null
  return {
    usd: (entrada * p.usdPorMilhaoEntrada + saida * p.usdPorMilhaoSaida) / 1e6,
    neuronios: (entrada * p.neuroniosPorMilhaoEntrada + saida * p.neuroniosPorMilhaoSaida) / 1e6,
  }
}
