import { RequestError } from '@hono/node-server'
import { Hono } from 'hono'
import { requestId } from 'hono/request-id'
import { secureHeaders } from 'hono/secure-headers'

import type { AppEnv } from './env.ts'
import { onError } from './errors.ts'
import { problem } from './problem.ts'

/**
 * Answers what goes wrong in the Node adapter, outside the service's own app.
 *
 * The adapter refuses some addresses and `Host` headers before the app runs, and
 * would answer them with an empty body. A small app gives them what every other
 * answer has: a problem, a request id and the security headers.
 */
export const answerListenerError = (cause: unknown) => {
  const app = new Hono<AppEnv>()

  app.use(requestId())
  app.use(secureHeaders())
  app.onError(onError)
  app.all('/', (c) => {
    if (cause instanceof RequestError) {
      return problem(c, 400, 'The address or the Host header is not valid')
    }
    // Hono passes only an Error to onError.
    throw cause instanceof Error ? cause : new Error('Unknown error')
  })

  return app.request('/')
}
