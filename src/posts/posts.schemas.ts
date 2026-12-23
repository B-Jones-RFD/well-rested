import { z } from '@hono/zod-openapi'

import { id, pathId } from '../http/ids.ts'
import { pageOf } from '../http/paging.ts'

export const Post = z
  .object({ id, userId: id, title: z.string(), body: z.string() })
  .openapi('Post')
export type Post = z.infer<typeof Post>

export const PostPage = pageOf(Post).openapi('PostPage')

const editable = z.strictObject({
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(10_000),
})

export const NewPost = editable.openapi('NewPost')
export type NewPost = z.infer<typeof NewPost>

export const PostChanges = editable
  .partial()
  .refine(
    (changes) => Object.keys(changes).length > 0,
    'Send at least one field'
  )
  .openapi('PostChanges', { minProperties: 1 })
export type PostChanges = z.infer<typeof PostChanges>

export const PostParams = z.object({ postId: pathId })
