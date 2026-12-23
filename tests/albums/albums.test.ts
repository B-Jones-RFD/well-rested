import { expect, it } from 'vitest'

import { createMemoryAlbumStore } from '../../src/albums/albums.store.ts'
import { createApp } from '../../src/app.ts'
import { createMemoryUserStore } from '../../src/users/users.store.ts'
import { anAlbum, aUser } from '../support/samples.ts'
import { emptyDeps } from '../support/stand-ins.ts'

const app = createApp({
  ...emptyDeps(),
  users: createMemoryUserStore([aUser(1), aUser(2)]),
  albums: createMemoryAlbumStore([anAlbum(1, 1), anAlbum(2, 2)]),
})

it.each([
  ['/v1/albums', [anAlbum(1, 1), anAlbum(2, 2)]],
  ['/v1/users/2/albums', [anAlbum(2, 2)]],
])('answers a page for %s', async (path, items) => {
  const res = await app.request(path)

  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({
    items,
    page: 1,
    pageSize: 20,
    total: items.length,
  })
})

it('answers one album', async () => {
  const res = await app.request('/v1/albums/1')

  expect(res.status).toBe(200)
  expect(await res.json()).toEqual(anAlbum(1, 1))
})

it.each([
  ['/v1/users/999/albums', 404],
  ['/v1/albums/999', 404],
  ['/v1/albums/abc', 400],
  ['/v1/users/abc/albums', 400],
  ['/v1/albums?page=0', 400],
])('answers %s as %i', async (path, status) => {
  const res = await app.request(path)

  expect(res.status).toBe(status)
  expect(await res.json()).toMatchObject({ status })
})
