import { beforeEach, describe, expect, it, vi } from 'vitest'

import { createApp } from '../../src/app.ts'
import { createMemoryCommentStore } from '../../src/comments/comments.store.ts'
import { createMemoryPostStore } from '../../src/posts/posts.store.ts'
import { createMemoryUserStore } from '../../src/users/users.store.ts'
import { aUser } from '../support/samples.ts'
import { emptyDeps } from '../support/stand-ins.ts'

const seed = [
  { id: 1, userId: 1, title: 'First', body: 'By user 1' },
  { id: 2, userId: 2, title: 'Second', body: 'By user 2' },
]
const removeByPost = vi.fn(async (_postId: number) => {})
let app: ReturnType<typeof createApp>

const send = (method: string, path: string, body: unknown) =>
  app.request(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

beforeEach(() => {
  removeByPost.mockClear()
  app = createApp({
    ...emptyDeps(),
    posts: createMemoryPostStore(seed),
    users: createMemoryUserStore([aUser(1), aUser(2)]),
    comments: { ...createMemoryCommentStore(), removeByPost },
  })
})

describe('reading posts', () => {
  it('answers a page of posts', async () => {
    const res = await app.request('/v1/posts?page=2&pageSize=1')

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      items: [seed[1]],
      page: 2,
      pageSize: 1,
      total: 2,
    })
  })

  it("answers only the user's posts", async () => {
    const res = await app.request('/v1/users/1/posts')

    expect(await res.json()).toMatchObject({ items: [seed[0]], total: 1 })
  })

  it('answers one post', async () => {
    const res = await app.request('/v1/posts/1')

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual(seed[0])
  })
})

describe('writing posts', () => {
  it('creates a post by the user in the path', async () => {
    const res = await send('POST', '/v1/users/2/posts', {
      title: 'New',
      body: 'Text',
    })

    expect(res.status).toBe(201)
    expect(res.headers.get('Location')).toBe('/v1/posts/3')
    expect(await res.json()).toEqual({
      id: 3,
      userId: 2,
      title: 'New',
      body: 'Text',
    })
  })

  it('changes only the fields it is sent', async () => {
    const res = await send('PATCH', '/v1/posts/1', { title: 'Changed' })

    expect(await res.json()).toEqual({ ...seed[0], title: 'Changed' })
  })

  it('removes a post and its comments', async () => {
    const res = await app.request('/v1/posts/1', { method: 'DELETE' })
    const after = await app.request('/v1/posts/1')

    expect(res.status).toBe(204)
    expect(after.status).toBe(404)
    expect(removeByPost).toHaveBeenCalledWith(1)
  })
})

describe('refusing requests', () => {
  it.each([
    ['GET', '/v1/posts/999', undefined, 404],
    ['GET', '/v1/users/999/posts', undefined, 404],
    ['POST', '/v1/users/999/posts', { title: 'New', body: 'Text' }, 404],
    ['PATCH', '/v1/posts/999', { title: 'Changed' }, 404],
    ['DELETE', '/v1/posts/999', undefined, 404],
    ['GET', '/v1/posts/abc', undefined, 400],
    ['DELETE', '/v1/posts/abc', undefined, 400],
    ['GET', '/v1/posts/0x1', undefined, 400],
    ['GET', '/v1/posts/1.0', undefined, 400],
    ['GET', '/v1/posts/1e0', undefined, 400],
    ['GET', '/v1/posts/01', undefined, 400],
    ['GET', '/v1/posts/0', undefined, 400],
    ['GET', '/v1/posts?pageSize=101', undefined, 400],
    ['GET', '/v1/posts?pageSize=1e1', undefined, 400],
    ['GET', '/v1/users/abc/posts', undefined, 400],
    ['POST', '/v1/users/1/posts', { title: '' }, 400],
    ['POST', '/v1/users/1/posts', { title: '   ', body: 'Text' }, 400],
    [
      'POST',
      '/v1/users/1/posts',
      { title: 'New', body: 'Text', userId: 2 },
      400,
    ],
    ['PATCH', '/v1/posts/1', {}, 400],
    ['PUT', '/v1/posts/1', { title: 'New', body: 'Text' }, 405],
  ])('answers %s %s with %o as %i', async (method, path, body, status) => {
    const res =
      body === undefined
        ? await app.request(path, { method })
        : await send(method, path, body)

    expect(res.status).toBe(status)
    expect(res.headers.get('Content-Type')).toBe('application/problem+json')
    expect(await res.json()).toMatchObject({ status })
  })
})
