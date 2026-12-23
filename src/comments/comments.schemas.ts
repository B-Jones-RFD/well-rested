import { z } from '@hono/zod-openapi'

import { id, pathId } from '../http/ids.ts'
import { pageOf } from '../http/paging.ts'
import { requiredText } from '../http/text.ts'

export const Comment = z
  .object({
    id,
    postId: id,
    name: z.string(),
    email: z.string(),
    body: z.string(),
  })
  .openapi('Comment')
export type Comment = z.infer<typeof Comment>

export const CommentPage = pageOf(Comment).openapi('CommentPage')

const editable = z.strictObject({
  name: requiredText(200),
  email: z.email().max(254),
  body: requiredText(10_000),
})

export const NewComment = editable.openapi('NewComment')
export type NewComment = z.infer<typeof NewComment>

export const CommentChanges = editable
  .partial()
  .refine(
    (changes) => Object.keys(changes).length > 0,
    'Send at least one field'
  )
  .openapi('CommentChanges', { minProperties: 1 })
export type CommentChanges = z.infer<typeof CommentChanges>

export const CommentParams = z.object({ commentId: pathId })
