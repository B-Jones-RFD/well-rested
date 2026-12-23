import { z } from '@hono/zod-openapi'

const PLAIN_DIGITS = /^(0|[1-9]\d*)$/

/**
 * Checks a number that arrives as text, in a path or a query string.
 *
 * Only plain digits are converted. `Number()` alone would also read `0x1`, `1.0`
 * and `1e0` as 1, and give one item several addresses.
 */
export const fromDigits = <T extends z.ZodType>(schema: T) =>
  z.preprocess(
    (value) =>
      typeof value === 'string' && PLAIN_DIGITS.test(value)
        ? Number(value)
        : value,
    schema
  )
