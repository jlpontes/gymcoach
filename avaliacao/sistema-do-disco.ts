import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { montarSistema } from '../src/montar.ts'

const RAIZ = join(import.meta.dirname, '..')

/** O mesmo prompt de sistema do Worker, lido do disco (para a avaliação e os testes). Com `contexto`, só a base relevante. */
export function sistemaDoDisco(contexto?: string): string {
  const prompt = readFileSync(join(RAIZ, 'prompt/sistema.md'), 'utf8')
  return montarSistema(prompt, arquivosDeConhecimento(), contexto)
}

export function arquivosDeConhecimento() {
  const pasta = join(RAIZ, 'conhecimento')
  return readdirSync(pasta)
    .filter((n) => n.endsWith('.md'))
    .map((nome) => ({ nome, texto: readFileSync(join(pasta, nome), 'utf8') }))
}
