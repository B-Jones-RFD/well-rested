import type { Page, PageQuery } from '../http/paging.ts'
import { paginate } from '../http/paging.ts'
import type { User } from './users.schemas.ts'

export type UserStore = {
  list(query: PageQuery): Promise<Page<User>>
  get(userId: number): Promise<User | undefined>
  exists(userId: number): Promise<boolean>
}

/** Keeps users in memory. */
export const createMemoryUserStore = (
  seed: readonly User[] = []
): UserStore => {
  const users = new Map(seed.map((user) => [user.id, user]))

  return {
    list: async (query) => paginate([...users.values()], query),
    get: async (userId) => users.get(userId),
    exists: async (userId) => users.has(userId),
  }
}
