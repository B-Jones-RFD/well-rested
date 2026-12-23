import type { Page, PageQuery } from '../http/paging.ts'
import { paginate } from '../http/paging.ts'
import type { Photo } from './photos.schemas.ts'

export type PhotoStore = {
  listByAlbum(albumId: number, query: PageQuery): Promise<Page<Photo>>
  get(photoId: number): Promise<Photo | undefined>
}

/** Keeps photos in memory. */
export const createMemoryPhotoStore = (
  seed: readonly Photo[] = []
): PhotoStore => {
  const photos = new Map(seed.map((photo) => [photo.id, photo]))

  return {
    listByAlbum: async (albumId, query) =>
      paginate(
        [...photos.values()].filter((photo) => photo.albumId === albumId),
        query
      ),

    get: async (photoId) => photos.get(photoId),
  }
}
