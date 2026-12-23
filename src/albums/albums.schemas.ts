import { z } from '@hono/zod-openapi'

import { id, pathId } from '../http/ids.ts'
import { pageOf } from '../http/paging.ts'

export const Album = z
  .object({ id, userId: id, title: z.string() })
  .openapi('Album')
export type Album = z.infer<typeof Album>

export const AlbumPage = pageOf(Album).openapi('AlbumPage')

export const AlbumParams = z.object({ albumId: pathId })
