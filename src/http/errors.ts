import type { Hook } from '@hono/zod-openapi'
import type { ErrorHandler, MiddlewareHandler, NotFoundHandler } from 'hono'
import { HTTPException } from 'hono/http-exception'

import { log } from '../log.ts'
import type { AppEnv } from './env.ts'
import { invalidRequest, jsonPointer } from './invalid-request.ts'
import { isProblemStatus, problem } from './problem.ts'

const PARTS = {
  json: 'body',
  form: 'body',
  param: 'path',
  query: 'query string',
  header: 'headers',
  cookie: 'cookies',
} as const

/** Answers a request that fails its route's schemas. */
export const rejectInvalid: Hook<unknown, AppEnv, string, unknown> = (
  result,
  c
) => {
  if (result.success) return
  const part = PARTS[result.target]
  const errors = result.error.issues.map(({ message, path }) =>
    part === 'body'
      ? { detail: message, pointer: jsonPointer(path) }
      : { detail: message, parameter: path.join('.') }
  )

  return invalidRequest(c, `The ${part} is not valid`, errors)
}

export const notFound: NotFoundHandler<AppEnv> = (c) =>
  problem(c, 404, 'Nothing is at that address')

/** Gives a 416 from serveStatic, which has an empty body, a problem. */
export const explainBadRange: MiddlewareHandler<AppEnv> = async (c, next) => {
  await next()
  if (c.res.status === 416) {
    c.res = problem(c, 416, 'The file has no bytes in that range')
  }
}

export const onError: ErrorHandler<AppEnv> = (err, c) => {
  // Hono's own refusals. Our code never throws these.
  if (err instanceof HTTPException) {
    if (err.status === 400) {
      return invalidRequest(c, 'The body could not be read', [
        { detail: err.message, pointer: '#' },
      ])
    }
    if (isProblemStatus(err.status)) return problem(c, err.status, err.message)
  }
  // The message is left out: it can quote data. The frames say where it happened.
  const frames = err.stack
    ?.split('\n')
    .filter((line) => line.trimStart().startsWith('at '))
  log('error', 'Request failed', {
    requestId: c.var.requestId,
    error: err.name,
    frames,
  })

  return problem(
    c,
    500,
    'Something went wrong. Quote the X-Request-Id header when reporting it'
  )
}
