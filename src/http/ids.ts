import { z } from '@hono/zod-openapi'

import { fromDigits } from './numbers.ts'

export const id = z.number().int().positive()

/** An id in a path. It arrives as text, so it is converted before it is checked. */
export const pathId = fromDigits(id)
