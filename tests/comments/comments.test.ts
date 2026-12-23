import { beforeEach, expect, it } from 'vitest'

import { createApp } from '../../src/app.ts'
import { createMemoryCommentStore } from '../../src/comments/comments.store.ts'
import { createMemoryPostStore } from '../../src/posts/posts.store.ts'
import { aComment } from '../support/samples.ts'
import { emptyDeps } from '../support/stand-ins.ts'

const posts = [1, 2].map((id) => ({ id, userId: 1, title: 'T', body: 'B' }))
const input = { name: 'Reader', email: 'new@example.com', body: 'Hello' }
let app: ReturnType<typeof createApp>

const send = (method: string, path: string, body?: unknown) =>
  body === undefined
    ? app.request(path, { method })
    : app.request(path, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

beforeEach(() => {
  app = createApp({
    ...emptyDeps(),
    posts: createMemoryPostStore(posts),
    comments: createMemoryCommentStore([aComment(1, 1), aComment(2, 2)]),
  })
})

it("answers only the post's comments", async () => {
  const res = await send('GET', '/v1/posts/1/comments')

  expect(res.status).toBe(200)
  expect(await res.json()).toMatchObject({ items: [aComment(1, 1)], total: 1 })
})

it('answers one comment', async () => {
  const res = await send('GET', '/v1/comments/2')

  expect(res.status).toBe(200)
  expect(await res.json()).toEqual(aComment(2, 2))
})

it('adds a comment to the post in the path', async () => {
  const res = await send('POST', '/v1/posts/2/comments', input)

  expect(res.status).toBe(201)
  expect(res.headers.get('Location')).toBe('/v1/comments/3')
  expect(await res.json()).toEqual({ id: 3, postId: 2, ...input })
})

it('changes only the fields it is sent', async () => {
  const res = await send('PATCH', '/v1/comments/1', { body: 'Changed' })

  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({ ...aComment(1, 1), body: 'Changed' })
})

it('removes a comment', async () => {
  const res = await send('DELETE', '/v1/comments/1')
  const after = await send('GET', '/v1/comments/1')

  expect(res.status).toBe(204)
  expect(after.status).toBe(404)
})

it("removes a post's comments, and no others, with the post", async () => {
  await send('DELETE', '/v1/posts/1')
  const removed = await send('GET', '/v1/comments/1')
  const kept = await send('GET', '/v1/comments/2')

  expect(removed.status).toBe(404)
  expect(kept.status).toBe(200)
})

it.each([
  ['GET', '/v1/posts/999/comments', undefined, 404],
  ['POST', '/v1/posts/999/comments', input, 404],
  ['GET', '/v1/comments/999', undefined, 404],
  ['PATCH', '/v1/comments/999', { body: 'Changed' }, 404],
  ['DELETE', '/v1/comments/999', undefined, 404],
  ['GET', '/v1/comments/abc', undefined, 400],
  ['DELETE', '/v1/comments/abc', undefined, 400],
  ['GET', '/v1/posts/1/comments?page=0', undefined, 400],
  ['POST', '/v1/posts/1/comments', { ...input, email: 'no' }, 400],
  ['POST', '/v1/posts/1/comments', { ...input, postId: 2 }, 400],
  ['PATCH', '/v1/comments/1', {}, 400],
])('answers %s %s with %o as %i', async (method, path, body, status) => {
  const res = await send(method, path, body)

  expect(res.status).toBe(status)
  expect(await res.json()).toMatchObject({ status })
})
