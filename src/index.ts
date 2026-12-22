/**
 * Ponto de entrada do Worker na Cloudflare. A lógica fica em app.ts (testável sem a Cloudflare).
 */
import { DurableObject } from 'cloudflare:workers'
import { tratar, type Ambiente } from './app.ts'
import { agendar, cancelar, chavePublica, disparar, esquecer, type Agendamento, type Cancelamento, type RespostaDoAviso } from './aviso.ts'
import { consumir, devolver, type Consumo } from './limite.ts'
import { sistemaPara } from './sistema.ts'
import { ehRotaDoTimer, tratarTimer, type AmbienteDoTimer } from './timer.ts'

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

/** Aviso de fim do descanso (src/aviso.ts): guarda a inscrição de push e o fim do descanso; o alarme manda o push. */
export class TimerAviso extends DurableObject<Env> {
  async chavePublica(): Promise<string> {
    return chavePublica(this.ctx.storage)
  }
  async agendar(pedido: Agendamento): Promise<RespostaDoAviso> {
    return agendar(this.ctx.storage, pedido)
  }
  async cancelar(pedido: Cancelamento): Promise<RespostaDoAviso> {
    return cancelar(this.ctx.storage, pedido)
  }
  async esquecer(): Promise<RespostaDoAviso> {
    return esquecer(this.ctx.storage)
  }
  override async alarm(): Promise<void> {
    await disparar(this.ctx.storage, (url, init) => fetch(url, init), Date.now())
  }
}

export default {
  async fetch(req, env) {
    if (ehRotaDoTimer(new URL(req.url).pathname)) {
      return tratarTimer(req, env as unknown as AmbienteDoTimer, { agora: Date.now() })
    }
    return tratar(req, env as unknown as Ambiente, { sistema: sistemaPara, agora: Date.now() })
  },
} satisfies ExportedHandler<Env & Segredos>
