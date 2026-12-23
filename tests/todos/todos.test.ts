import { expect, it } from 'vitest'

import { createApp } from '../../src/app.ts'
import { createMemoryTodoStore } from '../../src/todos/todos.store.ts'
import { createMemoryUserStore } from '../../src/users/users.store.ts'
import { aTodo, aUser } from '../support/samples.ts'
import { emptyDeps } from '../support/stand-ins.ts'

const open = aTodo(1, 1, false)
const done = aTodo(2, 1, true)
const othersDone = aTodo(3, 2, true)

const app = createApp({
  ...emptyDeps(),
  users: createMemoryUserStore([aUser(1), aUser(2)]),
  todos: createMemoryTodoStore([open, done, othersDone]),
})

it.each([
  ['/v1/todos', [open, done, othersDone]],
  ['/v1/todos?completed=true', [done, othersDone]],
  ['/v1/todos?completed=false', [open]],
  ['/v1/users/1/todos', [open, done]],
  ['/v1/users/1/todos?completed=true', [done]],
])('answers the right todos for %s', async (path, items) => {
  const res = await app.request(path)

  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({
    items,
    page: 1,
    pageSize: 20,
    total: items.length,
  })
})

it('answers one todo', async () => {
  const res = await app.request('/v1/todos/2')

  expect(res.status).toBe(200)
  expect(await res.json()).toEqual(done)
})

it.each([
  ['/v1/users/999/todos', 404],
  ['/v1/todos/999', 404],
  ['/v1/todos/abc', 400],
  ['/v1/users/abc/todos', 400],
  ['/v1/todos?completed=yes', 400],
])('answers %s as %i', async (path, status) => {
  const res = await app.request(path)

  expect(res.status).toBe(status)
  expect(await res.json()).toMatchObject({ status })
})
