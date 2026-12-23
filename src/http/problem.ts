import { z } from '@hono/zod-openapi'
import type { Context } from 'hono'

// The titles RFC 9110 gives these statuses, as `about:blank` calls for.
const TITLES = {
  400: 'Bad Request',
  404: 'Not Found',
  405: 'Method Not Allowed',
  413: 'Content Too Large',
  415: 'Unsupported Media Type',
  416: 'Range Not Satisfiable',
  500: 'Internal Server Error',
  503: 'Service Unavailable',
} as const

export type ProblemStatus = keyof typeof TITLES

export const isProblemStatus = (status: number): status is ProblemStatus =>
  status in TITLES

export const PROBLEM_HEADERS = { 'Content-Type': 'application/problem+json' }

/** The members every problem has (RFC 9457). Problem types add their own. */
export const problemMembers = {
  type: z.string(),
  title: z.string(),
  status: z.number().int(),
  detail: z.string(),
}

const Problem = z.object(problemMembers).openapi('Problem')

/** Declares, in a route's `responses`, an error its status fully explains. */
export const problemResponse = (description: string) => ({
  description,
  content: { 'application/problem+json': { schema: Problem } },
})

/** Declares the errors any route that takes a JSON body can answer with. */
export const bodyProblemResponses = {
  413: problemResponse('The body is over 1 MB'),
  415: problemResponse('The body is not sent as JSON'),
}

/** Answers with an error its status fully explains. */
export const problem = <S extends ProblemStatus>(
  c: Context,
  status: S,
  detail: string
) =>
  c.json(
    { type: 'about:blank', title: TITLES[status], status, detail },
    status,
    PROBLEM_HEADERS
  )
