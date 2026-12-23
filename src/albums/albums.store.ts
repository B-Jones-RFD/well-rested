import type { Page, PageQuery } from '../http/paging.ts'
import { paginate } from '../http/paging.ts'
import type { Album } from './albums.schemas.ts'

export type AlbumStore = {
  list(query: PageQuery): Promise<Page<Album>>
  listByUser(userId: number, query: PageQuery): Promise<Page<Album>>
  get(albumId: number): Promise<Album | undefined>
  exists(albumId: number): Promise<boolean>
}

/** Keeps albums in memory. */
export const createMemoryAlbumStore = (
  seed: readonly Album[] = []
): AlbumStore => {
  const albums = new Map(seed.map((album) => [album.id, album]))

  return {
    list: async (query) => paginate([...albums.values()], query),

    listByUser: async (userId, query) =>
      paginate(
        [...albums.values()].filter((album) => album.userId === userId),
        query
      ),

    get: async (albumId) => albums.get(albumId),

    exists: async (albumId) => albums.has(albumId),
  }
}
