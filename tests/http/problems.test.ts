import { afterEach, describe, expect, it, vi } from 'vitest'

import { createApp } from '../../src/app.ts'
import { jsonPointer } from '../../src/http/invalid-request.ts'
import { emptyDeps } from '../support/stand-ins.ts'

const app = createApp(emptyDeps())

const createPost = (body: string) =>
  app.request('/v1/users/1/posts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  })

afterEach(() => {
  vi.restoreAllMocks()
})

describe('an invalid request', () => {
  it('points to every fault in the body', async () => {
    const res = await createPost('{"title":""}')

    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({
      type: '/problems/invalid-request',
      title: 'Invalid request',
      status: 400,
      detail: 'The body is not valid',
      errors: [
        { detail: expect.any(String) as string, pointer: '#/title' },
        { detail: expect.any(String) as string, pointer: '#/body' },
      ],
    })
  })

  it('names the parameter at fault', async () => {
    const res = await app.request('/v1/posts?pageSize=101')

    expect(await res.json()).toMatchObject({
      type: '/problems/invalid-request',
      detail: 'The query string is not valid',
      errors: [{ parameter: 'pageSize' }],
    })
  })

  it('points to the whole body when it is not JSON', async () => {
    const res = await createPost('{')

    expect(res.status).toBe(400)
    expect(await res.json()).toMatchObject({
      type: '/problems/invalid-request',
      errors: [{ pointer: '#' }],
    })
  })

  it('has a type whose address is a page that explains it', async () => {
    const res = await app.request('/problems/invalid-request')

    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toContain('text/html')
  })
})

describe('a problem its status explains', () => {
  it('is about:blank, titled with the status phrase', async () => {
    const res = await app.request('/v1/posts/1')

    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({
      type: 'about:blank',
      title: 'Not Found',
      status: 404,
      detail: 'No post has that id',
    })
  })

  it('names the supported methods in Allow', async () => {
    const res = await app.request('/v1/posts/1', { method: 'PUT' })

    expect(res.status).toBe(405)
    expect(res.headers.get('Allow')).toContain('PATCH')
  })

  it('refuses a body type that is not declared', async () => {
    const res = await app.request('/v1/users/1/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: 'Text',
    })

    expect(res.status).toBe(415)
    expect(await res.json()).toMatchObject({ type: 'about:blank', status: 415 })
  })

  it('says nothing about the cause of an unexpected failure', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})
    const deps = emptyDeps()
    deps.posts.get = async () => {
      throw new Error('secret-host refused')
    }

    const res = await createApp(deps).request('/v1/posts/1')
    const body = await res.text()

    expect(res.status).toBe(500)
    expect(body).not.toContain('secret-host')
    expect(log).toHaveBeenCalledOnce()
    expect(JSON.stringify(log.mock.calls)).not.toContain('secret-host')
  })
})

it.each([
  [[], '#'],
  [['tags', 0], '#/tags/0'],
  [['a/b', 'c~d', 'e f'], '#/a~1b/c~0d/e%20f'],
])('writes the path %j as the pointer %s', (path, pointer) => {
  expect(jsonPointer(path)).toBe(pointer)
})
