import { expect, it } from 'vitest'

import { createMemoryAlbumStore } from '../../src/albums/albums.store.ts'
import { createApp } from '../../src/app.ts'
import { createMemoryPhotoStore } from '../../src/photos/photos.store.ts'
import { anAlbum, aPhoto } from '../support/samples.ts'
import { emptyDeps } from '../support/stand-ins.ts'

const app = createApp({
  ...emptyDeps(),
  albums: createMemoryAlbumStore([anAlbum(1, 1), anAlbum(2, 1)]),
  photos: createMemoryPhotoStore([aPhoto(1, 1), aPhoto(2, 2)]),
})

it("answers only the album's photos", async () => {
  const res = await app.request('/v1/albums/2/photos')

  expect(res.status).toBe(200)
  expect(await res.json()).toMatchObject({ items: [aPhoto(2, 2)], total: 1 })
})

it('answers one photo', async () => {
  const res = await app.request('/v1/photos/1')

  expect(res.status).toBe(200)
  expect(await res.json()).toEqual(aPhoto(1, 1))
})

it.each([
  ['/v1/albums/999/photos', 404],
  ['/v1/albums/1/photos?pageSize=101', 400],
  ['/v1/photos/999', 404],
  ['/v1/photos/abc', 400],
  // Photos are listed by album only.
  ['/v1/photos', 404],
])('answers %s as %i', async (path, status) => {
  const res = await app.request(path)

  expect(res.status).toBe(status)
  expect(await res.json()).toMatchObject({ status })
})
