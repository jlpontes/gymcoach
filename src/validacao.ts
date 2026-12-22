import { MAX_CONTEXTO } from './config.ts'
import { fatosDoContexto, motivoDoAjuste } from './fatos.ts'
import { ACOES, TIPOS, type Acao, type Analise, type ExercicioAnalisado, type Tipo } from './tipos.ts'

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
// Entrada: { contexto: string, tipo?: "treino" | "exercicio" | "periodo" | "corpo" }
// ---------------------------------------------------------------------------

export type ErroDeEntrada = { ok: false; erro: string; grande?: boolean }

/**
 * Linha que o texto de cada tipo novo precisa ter (docs/CONTRATO-TIPOS.md). Confere só que o app mandou
 * o texto certo para o tipo pedido; o tipo vem do campo `tipo`, nunca do texto.
 */
const MARCA_DO_TIPO: Record<Exclude<Tipo, 'treino'>, { re: RegExp; falta: string }> = {
  exercicio: { re: /^# Histórico do exercício/m, falta: 'a seção "# Histórico do exercício"' },
  periodo: { re: /^- Período: (semana|mês) /m, falta: 'a linha "- Período: semana ..." ou "- Período: mês ..."' },
  corpo: { re: /^- Peso \(média de 7 dias\): /m, falta: 'a linha "- Peso (média de 7 dias): ..."' },
}

export function validarEntrada(corpo: unknown): { ok: true; contexto: string; tipo: Tipo } | ErroDeEntrada {
  if (typeof corpo !== 'object' || corpo === null || Array.isArray(corpo)) {
    return { ok: false, erro: 'O corpo precisa ser um objeto JSON: { "contexto": "..." }.' }
  }
  const extras = Object.keys(corpo).filter((k) => k !== 'contexto' && k !== 'tipo')
  if (extras.length) return { ok: false, erro: `Campo não esperado: ${extras.join(', ')}.` }
  const { contexto, tipo: tipoBruto } = corpo as { contexto?: unknown; tipo?: unknown }
  if (typeof contexto !== 'string') return { ok: false, erro: 'Falta o campo "contexto" (texto).' }
  // Sem "tipo" (app 0.4.2 e anteriores) = análise de treino, como sempre foi
  if (tipoBruto !== undefined && !(TIPOS as readonly unknown[]).includes(tipoBruto)) {
    return { ok: false, erro: `O campo "tipo" precisa ser um destes: ${TIPOS.join(', ')}.` }
  }
  const tipo = (tipoBruto ?? 'treino') as Tipo
  const limpo = contexto.trim()
  if (limpo.length < 20) return { ok: false, erro: 'O contexto está vazio ou curto demais para analisar.' }
  if (limpo.length > MAX_CONTEXTO) {
    return { ok: false, grande: true, erro: `O contexto passou de ${MAX_CONTEXTO.toLocaleString('pt-BR')} caracteres.` }
  }
  if (tipo !== 'treino') {
    const marca = MARCA_DO_TIPO[tipo]
    if (!marca.re.test(limpo)) return { ok: false, erro: `O texto da análise "${tipo}" precisa ter ${marca.falta}.` }
    if (tipo === 'exercicio' && fatosDoContexto(limpo).length !== 1) {
      return { ok: false, erro: 'O texto da análise "exercicio" precisa ter exatamente uma linha "- Nome | permitido: ... | app: ...".' }
    }
  }
  return { ok: true, contexto: limpo, tipo }
}

// ---------------------------------------------------------------------------
// Saída: { resumo, exercicios: [{ nome, acao, motivo }], alertas }
// ---------------------------------------------------------------------------

const MAX = { resumo: 800, nome: 120, motivo: 400, alerta: 400, exercicios: 30, alertas: 6 }

/** Destaques que a análise de período pode trazer em `exercicios`. */
export const MAX_DESTAQUES_DO_PERIODO = 5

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
 * - com os fatos do app no texto (src/fatos.ts): só ações permitidas. Ação proibida é erro (o modelo tenta
 *   de novo); com `corrigir`, o código troca pela ação do app e explica. Cada troca vai em `ajustes`.
 * Por tipo de análise (`tipo`, padrão "treino"):
 * - treino: todos os exercícios dos fatos, na ordem do app; o esquecido entra com a decisão do app;
 * - exercicio: exatamente um item, o exercício pedido (se faltar, entra com a decisão do app);
 * - periodo: de 0 a 5 destaques, só exercícios do período, sem completar os ausentes;
 * - corpo: `exercicios` sempre vazio (o que o modelo mandar ali é descartado).
 */
export function validarSaida(bruto: unknown, contexto: string, opcoes: { corrigir?: boolean; tipo?: Tipo } = {}): Resultado<Analise> {
  const tipo = opcoes.tipo ?? 'treino'
  const erros: string[] = []
  if (typeof bruto !== 'object' || bruto === null || Array.isArray(bruto)) {
    return { ok: false, erros: ['a resposta não é um objeto JSON'] }
  }
  const r = bruto as Record<string, unknown>

  if (!textoNaoVazio(r.resumo)) erros.push('"resumo" precisa ser um texto não vazio')
  // No corpo, a lista é sempre vazia: nem vale gastar outra tentativa por causa dela
  if (tipo !== 'corpo' && !Array.isArray(r.exercicios)) erros.push('"exercicios" precisa ser uma lista')
  if (!Array.isArray(r.alertas)) erros.push('"alertas" precisa ser uma lista de textos')

  const contextoNorm = normalizar(contexto)
  // Treino: os exercícios das linhas de treino; tipos novos: os das linhas "permitido"
  const conhecidos = tipo === 'treino' ? nomesDeExercicios(contexto) : fatosDoContexto(contexto).map((f) => f.nome)
  const exercicios: ExercicioAnalisado[] = []
  const vistos = new Set<string>()
  if (tipo !== 'corpo' && Array.isArray(r.exercicios)) {
    r.exercicios.forEach((item, i) => {
      if (typeof item !== 'object' || item === null) return void erros.push(`exercicios[${i}] não é um objeto`)
      const e = item as Record<string, unknown>
      const acao = typeof e.acao === 'string' ? normalizar(e.acao) : ''
      if (!textoNaoVazio(e.nome)) erros.push(`exercicios[${i}].nome vazio`)
      if (!ACOES.includes(acao as Acao)) erros.push(`exercicios[${i}].acao deve ser "subir", "manter" ou "reduzir"`)
      if (!textoNaoVazio(e.motivo)) erros.push(`exercicios[${i}].motivo vazio`)
      if (!textoNaoVazio(e.nome) || !ACOES.includes(acao as Acao) || !textoNaoVazio(e.motivo)) return
      // No formato do GymApp, o nome precisa ser de um exercício do texto (e volta limpo);
      // em outro texto, basta aparecer nele. Nos tipos novos, só os exercícios das linhas "permitido".
      const canonico = conhecidos.length ? nomeCanonico(e.nome, conhecidos) : tipo === 'treino' ? e.nome.trim() : null
      if (!canonico) return // nome inventado: descarta só esse item
      const nome = cortar(canonico, MAX.nome)
      const chave = normalizar(nome)
      if (!contextoNorm.includes(chave) || vistos.has(chave)) return // inventado ou repetido
      vistos.add(chave)
      exercicios.push({ nome, acao: acao as Acao, motivo: cortar(e.motivo, MAX.motivo) })
    })
  }

  // Período: só os primeiros destaques contam (o que passar disso nem é conferido)
  if (tipo === 'periodo') exercicios.splice(MAX_DESTAQUES_DO_PERIODO)
  const ajustes = aplicarFatos(exercicios, vistos, contexto, erros, opcoes.corrigir ?? false, tipo)

  const alertas: string[] = []
  if (Array.isArray(r.alertas)) {
    r.alertas.forEach((a, i) => {
      if (typeof a !== 'string') return void erros.push(`alertas[${i}] não é texto`)
      if (a.trim()) alertas.push(cortar(a, MAX.alerta))
    })
  }

  if (erros.length) return { ok: false, erros }

  const maximo = tipo === 'exercicio' ? 1 : tipo === 'periodo' ? MAX_DESTAQUES_DO_PERIODO : tipo === 'corpo' ? 0 : MAX.exercicios
  const analise: Analise = {
    resumo: cortar(r.resumo as string, MAX.resumo),
    exercicios: exercicios.slice(0, maximo),
    alertas: alertas.slice(0, MAX.alertas),
  }
  if (textosDaAnalise(analise).some(propoeRebaixarRecorde)) {
    return { ok: false, erros: ['a resposta propõe rebaixar ou apagar um recorde, o que é proibido'] }
  }
  return ajustes.length ? { ok: true, valor: analise, ajustes } : { ok: true, valor: analise }
}

/**
 * Confere as ações contra os fatos do app e completa o que faltou (treino: todos os exercícios;
 * exercício: o exercício pedido; período e corpo: nada). Devolve os ajustes feitos.
 */
function aplicarFatos(
  exercicios: ExercicioAnalisado[],
  vistos: Set<string>,
  contexto: string,
  erros: string[],
  corrigir: boolean,
  tipo: Tipo,
): string[] {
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
  if (tipo === 'treino' || tipo === 'exercicio') {
    for (const f of fatos) {
      const chave = normalizar(f.nome)
      if (vistos.has(chave)) continue
      vistos.add(chave)
      exercicios.push({ nome: cortar(f.nome, MAX.nome), acao: f.permitidas[0]!, motivo: cortar(`Decisão do app: ${f.app}.`, MAX.motivo) })
      ajustes.push(`${f.nome}: completado com a decisão do app`)
    }
  }
  // Período: a ordem do modelo é a de importância; os outros tipos seguem a ordem do app
  if (tipo === 'periodo') return ajustes
  const ordem = (e: ExercicioAnalisado) => {
    const i = fatos.findIndex((f) => normalizar(f.nome) === normalizar(e.nome))
    return i === -1 ? fatos.length : i
  }
  exercicios.sort((a, b) => ordem(a) - ordem(b))
  return ajustes
}
