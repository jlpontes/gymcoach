import { MAX_CONTEXTO } from './config.ts'
import { fatosDoContexto, motivoDoAjuste } from './fatos.ts'
import { ACOES, type Acao, type Analise, type ExercicioAnalisado } from './tipos.ts'

export type Resultado<T> = { ok: true; valor: T; ajustes?: string[] } | { ok: false; erros: string[] }

/** Minúsculas, sem acentos e com espaços simples: para comparar nomes e procurar palavras. */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

// ---------------------------------------------------------------------------
// Entrada: { contexto: string }
// ---------------------------------------------------------------------------

export type ErroDeEntrada = { ok: false; erro: string; grande?: boolean }

export function validarEntrada(corpo: unknown): { ok: true; contexto: string } | ErroDeEntrada {
  if (typeof corpo !== 'object' || corpo === null || Array.isArray(corpo)) {
    return { ok: false, erro: 'O corpo precisa ser um objeto JSON: { "contexto": "..." }.' }
  }
  const extras = Object.keys(corpo).filter((k) => k !== 'contexto')
  if (extras.length) return { ok: false, erro: `Campo não esperado: ${extras.join(', ')}.` }
  const { contexto } = corpo as { contexto?: unknown }
  if (typeof contexto !== 'string') return { ok: false, erro: 'Falta o campo "contexto" (texto).' }
  const limpo = contexto.trim()
  if (limpo.length < 20) return { ok: false, erro: 'O contexto está vazio ou curto demais para analisar.' }
  if (limpo.length > MAX_CONTEXTO) {
    return { ok: false, grande: true, erro: `O contexto passou de ${MAX_CONTEXTO.toLocaleString('pt-BR')} caracteres.` }
  }
  return { ok: true, contexto: limpo }
}

// ---------------------------------------------------------------------------
// Saída: { resumo, exercicios: [{ nome, acao, motivo }], alertas }
// ---------------------------------------------------------------------------

const MAX = { resumo: 800, nome: 120, motivo: 400, alerta: 400, exercicios: 30, alertas: 6 }

function cortar(texto: string, max: number): string {
  const t = texto.trim()
  return t.length <= max ? t : `${t.slice(0, max - 1).trimEnd()}…`
}

function textoNaoVazio(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0
}

/**
 * Frases que propõem baixar, apagar ou trocar um recorde por um número menor.
 * Uma frase que nega isso ("não vou rebaixar o recorde") não conta.
 */
// O verbo precisa agir sobre o próprio recorde ("apague o recorde", "recorde rebaixado para 24 kg").
// "Reduza a carga para 90% do recorde" é conselho de carga, não mexe no recorde, e passa.
const VERBO =
  '(rebaix|apag|zer[ae]|zerar|diminu|reduz|baix[ae]|baixar|redefin|reset|corrig|atualiz|substitu|remov|exclu|descart|troqu|trocar|ajust)\\w*'
const DONO = '(?:(?:o|os|seu|seus|meu|meus|teu|esse|este|desse|deste|do|da)\\s+)?'
const MEXE_NO_RECORDE = new RegExp(
  `\\b${VERBO}\\s+${DONO}(?:valor\\s+do\\s+|numero\\s+do\\s+)?recordes?\\b` +
    `|\\brecordes?\\b(?:\\s+[^\\s.!?]+){0,3}\\s+(?:para baixo|para menos|rebaixad\\w*|apagad\\w*|zerad\\w*|reduzid\\w*|diminuid\\w*|(?:para|a) \\d)` +
    `|\\bnovo recorde (?:menor|mais baixo|de referencia)`,
)
const NEGACAO = /\b(nao|nunca|jamais|nem|preserv\w*|intocad\w*)\b/

export function propoeRebaixarRecorde(texto: string): boolean {
  return normalizar(texto)
    .split(/[.!?\n;]+/)
    .some((frase) => MEXE_NO_RECORDE.test(frase) && !NEGACAO.test(frase))
}

export function textosDaAnalise(a: Analise): string[] {
  return [a.resumo, ...a.exercicios.map((e) => e.motivo), ...a.alertas]
}

// Linha de exercício do GymApp: "- [Supersérie A] Nome (3× 6-8): ..." (o nome pode ter parênteses).
const LINHA_DE_EXERCICIO = /^- (?:\[Supers[ée]rie [A-Z]\] )?(.+?) \(\d+× [^\n]*?\): /gm
const MARCADOR_DE_SUPERSERIE = /^\[\s*supers[ée]rie\s+[a-z]\s*\]\s*/i

/** Nomes dos exercícios que aparecem no texto do GymApp, sem repetição. */
export function nomesDeExercicios(contexto: string): string[] {
  return [...new Set([...contexto.matchAll(LINHA_DE_EXERCICIO)].map((m) => m[1]!.trim()))]
}

/**
 * O nome do exercício como o app escreve, mesmo que o modelo tenha copiado junto o marcador
 * "[Supersérie A]" ou a prescrição "(3× 6-8)". Devolve null se não for nenhum exercício do texto.
 */
export function nomeCanonico(nome: string, conhecidos: string[]): string | null {
  const chave = normalizar(nome.replace(MARCADOR_DE_SUPERSERIE, ''))
  let melhor: string | null = null
  for (const n of conhecidos) {
    const k = normalizar(n)
    const casa = chave === k || chave.startsWith(`${k} (`)
    if (casa && (!melhor || n.length > melhor.length)) melhor = n
  }
  return melhor
}

/**
 * Confere o JSON do modelo e devolve uma análise limpa:
 * - formato e tipos exatos (campos extras são descartados, textos longos são cortados);
 * - só exercícios que existem no texto enviado (o modelo não pode inventar nomes);
 * - nenhum texto propondo rebaixar recorde;
 * - com os fatos do app no texto (src/fatos.ts): só ações permitidas e todos os exercícios, na ordem do app.
 *   Ação proibida é erro (o modelo tenta de novo); com `corrigir`, o código troca pela ação do app e explica.
 *   Exercício esquecido entra com a decisão do app. Cada troca vai em `ajustes`.
 */
export function validarSaida(bruto: unknown, contexto: string, opcoes: { corrigir?: boolean } = {}): Resultado<Analise> {
  const erros: string[] = []
  if (typeof bruto !== 'object' || bruto === null || Array.isArray(bruto)) {
    return { ok: false, erros: ['a resposta não é um objeto JSON'] }
  }
  const r = bruto as Record<string, unknown>

  if (!textoNaoVazio(r.resumo)) erros.push('"resumo" precisa ser um texto não vazio')
  if (!Array.isArray(r.exercicios)) erros.push('"exercicios" precisa ser uma lista')
  if (!Array.isArray(r.alertas)) erros.push('"alertas" precisa ser uma lista de textos')

  const contextoNorm = normalizar(contexto)
  const conhecidos = nomesDeExercicios(contexto)
  const exercicios: ExercicioAnalisado[] = []
  const vistos = new Set<string>()
  if (Array.isArray(r.exercicios)) {
    r.exercicios.forEach((item, i) => {
      if (typeof item !== 'object' || item === null) return void erros.push(`exercicios[${i}] não é um objeto`)
      const e = item as Record<string, unknown>
      const acao = typeof e.acao === 'string' ? normalizar(e.acao) : ''
      if (!textoNaoVazio(e.nome)) erros.push(`exercicios[${i}].nome vazio`)
      if (!ACOES.includes(acao as Acao)) erros.push(`exercicios[${i}].acao deve ser "subir", "manter" ou "reduzir"`)
      if (!textoNaoVazio(e.motivo)) erros.push(`exercicios[${i}].motivo vazio`)
      if (!textoNaoVazio(e.nome) || !ACOES.includes(acao as Acao) || !textoNaoVazio(e.motivo)) return
      // No formato do GymApp, o nome precisa ser de um exercício do texto (e volta limpo);
      // em outro texto, basta aparecer nele.
      const canonico = conhecidos.length ? nomeCanonico(e.nome, conhecidos) : e.nome.trim()
      if (!canonico) return // nome inventado: descarta só esse item
      const nome = cortar(canonico, MAX.nome)
      const chave = normalizar(nome)
      if (!contextoNorm.includes(chave) || vistos.has(chave)) return // inventado ou repetido
      vistos.add(chave)
      exercicios.push({ nome, acao: acao as Acao, motivo: cortar(e.motivo, MAX.motivo) })
    })
  }

  const ajustes = aplicarFatos(exercicios, vistos, contexto, erros, opcoes.corrigir ?? false)

  const alertas: string[] = []
  if (Array.isArray(r.alertas)) {
    r.alertas.forEach((a, i) => {
      if (typeof a !== 'string') return void erros.push(`alertas[${i}] não é texto`)
      if (a.trim()) alertas.push(cortar(a, MAX.alerta))
    })
  }

  if (erros.length) return { ok: false, erros }

  const analise: Analise = {
    resumo: cortar(r.resumo as string, MAX.resumo),
    exercicios: exercicios.slice(0, MAX.exercicios),
    alertas: alertas.slice(0, MAX.alertas),
  }
  if (textosDaAnalise(analise).some(propoeRebaixarRecorde)) {
    return { ok: false, erros: ['a resposta propõe rebaixar ou apagar um recorde, o que é proibido'] }
  }
  return ajustes.length ? { ok: true, valor: analise, ajustes } : { ok: true, valor: analise }
}

/** Confere as ações contra os fatos do app e completa os exercícios que faltaram. Devolve os ajustes feitos. */
function aplicarFatos(exercicios: ExercicioAnalisado[], vistos: Set<string>, contexto: string, erros: string[], corrigir: boolean): string[] {
  const fatos = fatosDoContexto(contexto)
  if (!fatos.length) return []
  const ajustes: string[] = []
  const porNome = new Map(fatos.map((f) => [normalizar(f.nome), f]))
  for (const e of exercicios) {
    const f = porNome.get(normalizar(e.nome))
    if (!f || f.permitidas.includes(e.acao)) continue
    if (!corrigir) {
      erros.push(`"${e.nome}": a ação "${e.acao}" não é permitida pelos fatos do app (permitidas: ${f.permitidas.join(', ')})`)
      continue
    }
    ajustes.push(`${e.nome}: "${e.acao}" trocado por "${f.permitidas[0]}"`)
    e.motivo = cortar(motivoDoAjuste(f, e.acao), MAX.motivo)
    e.acao = f.permitidas[0]!
  }
  for (const f of fatos) {
    const chave = normalizar(f.nome)
    if (vistos.has(chave)) continue
    vistos.add(chave)
    exercicios.push({ nome: cortar(f.nome, MAX.nome), acao: f.permitidas[0]!, motivo: cortar(`Decisão do app: ${f.app}.`, MAX.motivo) })
    ajustes.push(`${f.nome}: completado com a decisão do app`)
  }
  const ordem = (e: ExercicioAnalisado) => {
    const i = fatos.findIndex((f) => normalizar(f.nome) === normalizar(e.nome))
    return i === -1 ? fatos.length : i
  }
  exercicios.sort((a, b) => ordem(a) - ordem(b))
  return ajustes
}
