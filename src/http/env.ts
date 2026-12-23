import type { RequestIdVariables } from 'hono/request-id'

/** What every request carries on its context. Never stores or clients. */
export type AppEnv = { Variables: RequestIdVariables }
