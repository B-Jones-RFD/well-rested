import { expect, it } from 'vitest'

import { createApp } from '../../src/app.ts'
import { createMemoryUserStore } from '../../src/users/users.store.ts'
import { aUser } from '../support/samples.ts'
import { emptyDeps } from '../support/stand-ins.ts'

const app = createApp({
  ...emptyDeps(),
  users: createMemoryUserStore([aUser(1), aUser(2)]),
})

it('answers a page of users', async () => {
  const res = await app.request('/v1/users?pageSize=1')

  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({
    items: [aUser(1)],
    page: 1,
    pageSize: 1,
    total: 2,
  })
})

it('answers one user', async () => {
  const res = await app.request('/v1/users/2')

  expect(res.status).toBe(200)
  expect(await res.json()).toEqual(aUser(2))
})

it.each([
  ['GET', '/v1/users/999', 404],
  ['GET', '/v1/users/abc', 400],
  ['GET', '/v1/users?page=0', 400],
  ['DELETE', '/v1/users/1', 405],
])('answers %s %s as %i', async (method, path, status) => {
  const res = await app.request(path, { method })

  expect(res.status).toBe(status)
  expect(await res.json()).toMatchObject({ status })
})
