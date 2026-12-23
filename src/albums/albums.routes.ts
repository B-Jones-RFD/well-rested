import { createRoute, OpenAPIHono } from '@hono/zod-openapi'

import type { AppEnv } from '../http/env.ts'
import { invalidRequestResponse } from '../http/invalid-request.ts'
import { PageQuery } from '../http/paging.ts'
import { problem, problemResponse } from '../http/problem.ts'
import { UserParams } from '../users/users.schemas.ts'
import { Album, AlbumPage, AlbumParams } from './albums.schemas.ts'
import type { AlbumStore } from './albums.store.ts'

/** What the album routes need. Of users, only whether one exists. */
export type AlbumDeps = {
  albums: AlbumStore
  users: { exists(userId: number): Promise<boolean> }
}

const tags = ['Albums']

const listAlbums = createRoute({
  method: 'get',
  path: '/albums',
  tags,
  request: { query: PageQuery },
  responses: {
    200: {
      description: 'A page of albums',
      content: { 'application/json': { schema: AlbumPage } },
    },
    400: invalidRequestResponse,
  },
})

const listUserAlbums = createRoute({
  method: 'get',
  path: '/users/{userId}/albums',
  tags,
  request: { params: UserParams, query: PageQuery },
  responses: {
    200: {
      description: "A page of the user's albums",
      content: { 'application/json': { schema: AlbumPage } },
    },
    400: invalidRequestResponse,
    404: problemResponse('No such user'),
  },
})

const getAlbum = createRoute({
  method: 'get',
  path: '/albums/{albumId}',
  tags,
  request: { params: AlbumParams },
  responses: {
    200: {
      description: 'The album',
      content: { 'application/json': { schema: Album } },
    },
    400: invalidRequestResponse,
    404: problemResponse('No such album'),
  },
})

export const albumRoutes = ({ albums, users }: AlbumDeps) =>
  new OpenAPIHono<AppEnv>()
    .openapi(listAlbums, async (c) => {
      const page = await albums.list(c.req.valid('query'))

      return c.json(page, 200)
    })

    .openapi(listUserAlbums, async (c) => {
      const { userId } = c.req.valid('param')
      if (!(await users.exists(userId))) {
        return problem(c, 404, 'No user has that id')
      }
      const page = await albums.listByUser(userId, c.req.valid('query'))

      return c.json(page, 200)
    })

    .openapi(getAlbum, async (c) => {
      const { albumId } = c.req.valid('param')
      const album = await albums.get(albumId)
      if (!album) return problem(c, 404, 'No album has that id')

      return c.json(album, 200)
    })
