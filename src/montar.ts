/** Um arquivo da base de conhecimento (conhecimento/*.md). */
export interface Arquivo {
  nome: string
  texto: string
}

/**
 * Junta o prompt de sistema com a base de conhecimento, em ordem alfabética de arquivo.
 * Usado pelo Worker (arquivos embutidos no deploy) e pela avaliação (arquivos lidos do disco),
 * para os dois mandarem exatamente o mesmo texto ao modelo.
 */
export function montarSistema(prompt: string, conhecimento: Arquivo[]): string {
  const partes = [...conhecimento]
    .sort((a, b) => a.nome.localeCompare(b.nome))
    .map((a) => `<!-- ${a.nome} -->\n${a.texto.trim()}`)
  return [prompt.trim(), '', '# Base de conhecimento', '', ...partes].join('\n\n')
}
