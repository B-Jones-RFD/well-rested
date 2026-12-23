import { createRoute, OpenAPIHono, z } from '@hono/zod-openapi'

import type { AppEnv } from '../http/env.ts'
import { problem, problemResponse } from '../http/problem.ts'

export type HealthDeps = {
  health: {
    /** Whether everything a request depends on can be reached. */
    ready(): Promise<boolean>
  }
}

const Health = z.object({ status: z.literal('ok') }).openapi('Health')
const OK = { status: 'ok' } as const
const NO_STORE = { 'Cache-Control': 'no-store' }

const tags = ['Health']

const live = createRoute({
  method: 'get',
  path: '/health/live',
  tags,
  responses: {
    200: {
      description: 'The process is running',
      content: { 'application/json': { schema: Health } },
    },
  },
})

const ready = createRoute({
  method: 'get',
  path: '/health/ready',
  tags,
  responses: {
    200: {
      description: 'The service can answer requests',
      content: { 'application/json': { schema: Health } },
    },
    503: problemResponse('Something the service depends on does not respond'),
  },
})

export const healthRoutes = ({ health }: HealthDeps) =>
  new OpenAPIHono<AppEnv>()
    .openapi(live, (c) => c.json(OK, 200, NO_STORE))

    .openapi(ready, async (c) => {
      if (!(await health.ready())) {
        return problem(c, 503, 'Something this service depends on is down')
      }

      return c.json(OK, 200, NO_STORE)
    })
