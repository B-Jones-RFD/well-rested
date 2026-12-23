import { createRoute, OpenAPIHono } from '@hono/zod-openapi'

import { AlbumParams } from '../albums/albums.schemas.ts'
import type { AppEnv } from '../http/env.ts'
import { invalidRequestResponse } from '../http/invalid-request.ts'
import { PageQuery } from '../http/paging.ts'
import { problem, problemResponse } from '../http/problem.ts'
import { Photo, PhotoPage, PhotoParams } from './photos.schemas.ts'
import type { PhotoStore } from './photos.store.ts'

/** What the photo routes need. Of albums, only whether one exists. */
export type PhotoDeps = {
  photos: PhotoStore
  albums: { exists(albumId: number): Promise<boolean> }
}

const tags = ['Photos']

const listAlbumPhotos = createRoute({
  method: 'get',
  path: '/albums/{albumId}/photos',
  tags,
  request: { params: AlbumParams, query: PageQuery },
  responses: {
    200: {
      description: "A page of the album's photos",
      content: { 'application/json': { schema: PhotoPage } },
    },
    400: invalidRequestResponse,
    404: problemResponse('No such album'),
  },
})

const getPhoto = createRoute({
  method: 'get',
  path: '/photos/{photoId}',
  tags,
  request: { params: PhotoParams },
  responses: {
    200: {
      description: 'The photo',
      content: { 'application/json': { schema: Photo } },
    },
    400: invalidRequestResponse,
    404: problemResponse('No such photo'),
  },
})

export const photoRoutes = ({ photos, albums }: PhotoDeps) =>
  new OpenAPIHono<AppEnv>()
    .openapi(listAlbumPhotos, async (c) => {
      const { albumId } = c.req.valid('param')
      if (!(await albums.exists(albumId))) {
        return problem(c, 404, 'No album has that id')
      }
      const page = await photos.listByAlbum(albumId, c.req.valid('query'))

      return c.json(page, 200)
    })

    .openapi(getPhoto, async (c) => {
      const { photoId } = c.req.valid('param')
      const photo = await photos.get(photoId)
      if (!photo) return problem(c, 404, 'No photo has that id')

      return c.json(photo, 200)
    })
