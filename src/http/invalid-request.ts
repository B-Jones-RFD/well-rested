import { z } from '@hono/zod-openapi'
import type { Context } from 'hono'

import { PROBLEM_HEADERS, problemMembers } from './problem.ts'

const Fault = z
  .object({
    detail: z.string(),
    pointer: z.string().optional().openapi({
      description: 'Where in the body the fault is, as a JSON Pointer',
      example: '#/title',
    }),
    parameter: z.string().optional().openapi({
      description: 'The path, query or header parameter at fault',
      example: 'pageSize',
    }),
  })
  .openapi('Fault')
export type Fault = z.infer<typeof Fault>

const InvalidRequest = z
  .object({ ...problemMembers, errors: z.array(Fault) })
  .openapi('InvalidRequest')

/** Declares the invalid-request problem in a route's `responses`. */
export const invalidRequestResponse = {
  description: 'The request is not valid. `errors` lists every fault found',
  content: { 'application/problem+json': { schema: InvalidRequest } },
}

/**
 * Answers a request that cannot be used as it was sent.
 *
 * The type's address is documented in `public/problems/invalid-request`.
 */
export const invalidRequest = (c: Context, detail: string, errors: Fault[]) =>
  c.json(
    {
      type: '/problems/invalid-request',
      title: 'Invalid request',
      status: 400,
      detail,
      errors,
    },
    400,
    PROBLEM_HEADERS
  )

/** A JSON Pointer (RFC 6901) in its URI fragment form, such as `#/tags/0`. */
export const jsonPointer = (path: readonly PropertyKey[]): string => {
  const segments = path.map((key) => {
    const escaped = String(key).replaceAll('~', '~0').replaceAll('/', '~1')

    return `/${encodeURIComponent(escaped)}`
  })

  return `#${segments.join('')}`
}
