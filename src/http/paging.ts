import { z } from '@hono/zod-openapi'

import { fromDigits } from './numbers.ts'

export const PageQuery = z.object({
  page: fromDigits(z.number().int().min(1)).default(1),
  pageSize: fromDigits(z.number().int().min(1).max(100)).default(20),
})
export type PageQuery = z.infer<typeof PageQuery>

/** The schema of a page of `item`. */
export const pageOf = <T extends z.ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    page: z.number().int(),
    pageSize: z.number().int(),
    total: z.number().int(),
  })

export type Page<T> = Omit<z.infer<ReturnType<typeof pageOf>>, 'items'> & {
  items: T[]
}

export const paginate = <T>(
  all: readonly T[],
  { page, pageSize }: PageQuery
): Page<T> => ({
  items: all.slice((page - 1) * pageSize, page * pageSize),
  page,
  pageSize,
  total: all.length,
})
