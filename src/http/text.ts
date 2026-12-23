import { z } from '@hono/zod-openapi'

/** Text a caller must fill in, at most `max` characters long. */
export const requiredText = (max: number) =>
  z.string().trim().min(1).max(max).openapi({
    description: 'Surrounding spaces are removed before the length is checked',
  })
