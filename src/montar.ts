/** Um arquivo da base de conhecimento (conhecimento/*.md). */
export interface Arquivo {
  nome: string
  texto: string
}

/**
 * Arquivos que só entram quando o texto dos treinos tem o assunto (economiza tokens e neurônios).
 * Os demais entram sempre. Texto sem os fatos do app (versão antiga): entra tudo.
 */
const SO_QUANDO: Record<string, RegExp> = {
  'cluster-sets.md': /blocos\)/,
  'myo-reps.md': /\bativ \d/,
  'superseries.md': /\[Supersérie [A-Z]\]/,
  'volta-de-pausa.md': /^- (Pausa|Volta de pausa|Modo retorno)|dias parado|voltando de pausa/m,
  'dor-e-lesao.md': /\b(dor|dores|les[aã]o|pontada|machuc\w*|machuqu\w*)\b/i,
}

export function arquivosRelevantes(conhecimento: Arquivo[], contexto: string | undefined): Arquivo[] {
  if (contexto === undefined || !contexto.includes('# Fatos calculados pelo app')) return conhecimento
  return conhecimento.filter((a) => !(a.nome in SO_QUANDO) || SO_QUANDO[a.nome]!.test(contexto))
}

/**
 * Junta o prompt de sistema com a base de conhecimento, em ordem alfabética de arquivo.
 * Com `contexto`, só os arquivos que interessam a esses treinos (arquivosRelevantes).
 * Usado pelo Worker (arquivos embutidos no deploy) e pela avaliação (arquivos lidos do disco),
 * para os dois mandarem exatamente o mesmo texto ao modelo.
 */
export function montarSistema(prompt: string, conhecimento: Arquivo[], contexto?: string): string {
  const partes = arquivosRelevantes(conhecimento, contexto)
    .sort((a, b) => a.nome.localeCompare(b.nome))
    .map((a) => `<!-- ${a.nome} -->\n${a.texto.trim()}`)
  return [prompt.trim(), '', '# Base de conhecimento', '', ...partes].join('\n\n')
}
