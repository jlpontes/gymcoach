/**
 * Ponto de entrada do Worker na Cloudflare. A lógica fica em app.ts (testável sem a Cloudflare).
 */
import { DurableObject } from 'cloudflare:workers'
import { tratar, type Ambiente } from './app.ts'
import { consumir, devolver, type Consumo } from './limite.ts'
import { sistemaPara } from './sistema.ts'

type Segredos = { COACH_TOKEN?: string }

/** Contador do limite diário: uma única instância ("global"), gravada no SQLite do Durable Object. */
export class LimiteDiario extends DurableObject<Env> {
  async consumir(dia: string, limite: number): Promise<Consumo> {
    return consumir(this.ctx.storage, dia, limite)
  }
  async devolver(dia: string): Promise<void> {
    return devolver(this.ctx.storage, dia)
  }
}

export default {
  async fetch(req, env) {
    return tratar(req, env as unknown as Ambiente, { sistema: sistemaPara, agora: Date.now() })
  },
} satisfies ExportedHandler<Env & Segredos>
