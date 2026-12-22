/**
 * Avaliação do Coach com o modelo de verdade (gasta neurônios da conta da Cloudflare).
 *
 *   npm run avaliar                                   # modelo do wrangler.jsonc, todos os casos
 *   npm run avaliar -- --modelos @cf/openai/gpt-oss-20b,@cf/openai/gpt-oss-120b
 *   npm run avaliar -- --caso 03                      # só um caso
 *   npm run avaliar -- --caso 14,15,16                # só estes casos
 *   npm run avaliar -- --tipo exercicio,periodo,corpo # só os casos destes tipos de análise
 *   npm run avaliar -- --repeticoes 2                 # roda cada caso 2 vezes (mede a variação)
 *
 * Precisa de `npx wrangler login` uma vez. Usa exatamente o mesmo prompt, a mesma chamada ao modelo
 * e a mesma conferência de resposta do Worker (src/coach.ts).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { getPlatformProxy } from 'wrangler'
import { analisar } from '../src/coach.ts'
import type { Analise, ModeloIA, Uso } from '../src/tipos.ts'
import { conferir, filtrarCasos, lerCasos, type Caso, type Falha } from './casos.ts'
import { custo, NEURONIOS_GRATIS_POR_DIA } from './precos.ts'
import { sistemaDoDisco } from './sistema-do-disco.ts'

const RAIZ = join(import.meta.dirname, '..')

const { values } = parseArgs({
  options: {
    modelos: { type: 'string' },
    caso: { type: 'string' },
    tipo: { type: 'string' },
    repeticoes: { type: 'string', default: '1' },
    paralelo: { type: 'string', default: '3' },
  },
})

function modeloDoWrangler(): string {
  const cfg = readFileSync(join(RAIZ, 'wrangler.jsonc'), 'utf8')
  const m = /"MODELO":\s*"([^"]+)"/.exec(cfg)
  if (!m) throw new Error('MODELO não encontrado no wrangler.jsonc')
  return m[1]!
}

interface Execucao {
  caso: string
  rodada: number
  passou: boolean
  falhas: Falha[]
  erro?: string
  segundos: number
  uso: Uso | null
  usoEstimado: boolean
  tentativas: number
  /** Trocas que o código fez para seguir os fatos do app (a IA errou e o código corrigiu) */
  ajustes: string[]
  analise?: Analise
}

/** Roda `tarefas` com no máximo `n` ao mesmo tempo. */
async function emParalelo<T>(n: number, tarefas: (() => Promise<T>)[]): Promise<T[]> {
  const saida: T[] = []
  let proxima = 0
  await Promise.all(
    Array.from({ length: Math.min(n, tarefas.length) }, async () => {
      while (proxima < tarefas.length) {
        const i = proxima++
        saida[i] = await tarefas[i]!()
      }
    }),
  )
  return saida
}

const estimarTokens = (texto: string) => Math.round(texto.length / 3.5)

async function rodarCaso(ai: ModeloIA, modelo: string, caso: Caso, rodada: number): Promise<Execucao> {
  const inicio = Date.now()
  // Igual ao Worker: só a parte da base de conhecimento que interessa a este texto
  const sistema = sistemaDoDisco(caso.contexto, caso.tipo)
  try {
    const r = await analisar({ ai, modelo, sistema, contexto: caso.contexto, tipo: caso.tipo })
    const falhas = conferir(caso, r.analise)
    const uso = r.uso ?? { entrada: estimarTokens(sistema + caso.contexto) * r.tentativas, saida: estimarTokens(JSON.stringify(r.analise)) }
    return {
      caso: caso.id,
      rodada,
      passou: falhas.length === 0,
      falhas,
      segundos: (Date.now() - inicio) / 1000,
      uso,
      usoEstimado: !r.uso,
      tentativas: r.tentativas,
      ajustes: r.ajustes,
      analise: r.analise,
    }
  } catch (e) {
    const err = e as Error & { detalhes?: string[] }
    return {
      caso: caso.id,
      rodada,
      passou: false,
      falhas: [],
      erro: `${err.message}${err.detalhes?.length ? `: ${err.detalhes.join('; ')}` : ''}`,
      segundos: (Date.now() - inicio) / 1000,
      uso: null,
      usoEstimado: false,
      tentativas: 0,
      ajustes: [],
    }
  }
}

const brl = (n: number, casas = 4) => n.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })

async function main() {
  const modelos = values.modelos ? values.modelos.split(',').map((m) => m.trim()) : [modeloDoWrangler()]
  const casos = filtrarCasos(lerCasos(), values.caso, values.tipo)
  const repeticoes = Number(values.repeticoes)
  if (!casos.length) throw new Error('nenhum caso encontrado')

  const proxy = await getPlatformProxy<{ AI: ModeloIA }>({ configPath: join(RAIZ, 'wrangler.jsonc') })
  const resumo: Record<string, unknown>[] = []
  let algumAbaixo = false
  try {
    for (const modelo of modelos) {
      console.log(`\n=== ${modelo} — ${casos.length} casos × ${repeticoes} ===`)
      const tarefas = casos.flatMap((c) => Array.from({ length: repeticoes }, (_, r) => () => rodarCaso(proxy.env.AI, modelo, c, r + 1)))
      const execs = await emParalelo(Number(values.paralelo), tarefas)

      for (const e of execs) {
        const marca = e.passou ? '✅' : '❌'
        const extra =
          (e.erro ? ` ERRO: ${e.erro}` : e.falhas.map((f) => `\n     - [${f.checagem}] ${f.detalhe}`).join('')) +
          e.ajustes.map((a) => `\n     🔧 ajustado pelo código: ${a}`).join('')
        console.log(`${marca} ${e.caso}${repeticoes > 1 ? ` (rodada ${e.rodada})` : ''} · ${e.segundos.toFixed(1)} s${e.tentativas > 1 ? ` · ${e.tentativas} tentativas` : ''}${extra}`)
      }

      const aprovadas = execs.filter((e) => e.passou).length
      const nota = (10 * aprovadas) / execs.length
      const comUso = execs.filter((e) => e.uso)
      const media = (f: (e: Execucao) => number) => (comUso.length ? comUso.reduce((s, e) => s + f(e), 0) / comUso.length : 0)
      const entrada = media((e) => e.uso!.entrada)
      const saida = media((e) => e.uso!.saida)
      const c = custo(modelo, entrada, saida)
      const segundos = execs.reduce((s, e) => s + e.segundos, 0) / execs.length
      if (nota < 9) algumAbaixo = true

      const semAjuda = execs.filter((e) => e.passou && !e.ajustes.some((a) => a.includes('trocado'))).length
      console.log(`\nNota: ${brl(nota, 1)} de 10 (${aprovadas}/${execs.length} casos) · ${brl(segundos, 1)} s por análise`)
      console.log(`A IA acertou sozinha (sem o código trocar ação): ${semAjuda}/${execs.length} casos`)
      if (c && comUso.length) {
        console.log(
          `Tokens por análise: ~${Math.round(entrada)} de entrada + ~${Math.round(saida)} de saída${comUso.some((e) => e.usoEstimado) ? ' (estimado: o modelo não informou)' : ''}`,
        )
        console.log(
          `Custo por análise: ~${brl(c.neuronios, 0)} neurônios ≈ US$ ${brl(c.usd)} · grátis até ~${Math.floor(NEURONIOS_GRATIS_POR_DIA / c.neuronios)} análises/dia`,
        )
      }
      resumo.push({ modelo, nota, aprovadas, total: execs.length, segundos, tokensEntrada: entrada, tokensSaida: saida, custo: c, execs })
    }
  } finally {
    await proxy.dispose()
  }

  mkdirSync(join(RAIZ, 'avaliacao/resultados'), { recursive: true })
  const arquivo = join(RAIZ, `avaliacao/resultados/${new Date().toISOString().replace(/[:.]/g, '-')}.json`)
  writeFileSync(arquivo, JSON.stringify(resumo, null, 2))
  console.log(`\nDetalhes (com as respostas): ${arquivo}`)
  if (algumAbaixo) process.exitCode = 1
}

await main()
