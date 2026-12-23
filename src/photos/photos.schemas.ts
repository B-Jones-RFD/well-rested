import { z } from '@hono/zod-openapi'

import { id, pathId } from '../http/ids.ts'
import { pageOf } from '../http/paging.ts'

export const Photo = z
  .object({
    id,
    albumId: id,
    title: z.string(),
    url: z.string(),
    thumbnailUrl: z.string(),
  })
  .openapi('Photo')
export type Photo = z.infer<typeof Photo>

export const PhotoPage = pageOf(Photo).openapi('PhotoPage')

export const PhotoParams = z.object({ photoId: pathId })
