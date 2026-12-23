import { z } from '@hono/zod-openapi'

import { id, pathId } from '../http/ids.ts'
import { pageOf, PageQuery } from '../http/paging.ts'

export const Todo = z
  .object({ id, userId: id, title: z.string(), completed: z.boolean() })
  .openapi('Todo')
export type Todo = z.infer<typeof Todo>

export const TodoPage = pageOf(Todo).openapi('TodoPage')

export const TodoQuery = PageQuery.extend({
  // Query values arrive as text. `z.coerce.boolean()` would read "false" as true.
  completed: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
})
export type TodoQuery = z.infer<typeof TodoQuery>

export const TodoParams = z.object({ todoId: pathId })
