import type { Page, PageQuery } from '../http/paging.ts'
import { paginate } from '../http/paging.ts'
import type { NewPost, Post, PostChanges } from './posts.schemas.ts'

export type PostStore = {
  list(query: PageQuery): Promise<Page<Post>>
  listByUser(userId: number, query: PageQuery): Promise<Page<Post>>
  get(postId: number): Promise<Post | undefined>
  exists(postId: number): Promise<boolean>
  create(userId: number, input: NewPost): Promise<Post>
  /** Answers undefined when there is no such post. */
  update(postId: number, changes: PostChanges): Promise<Post | undefined>
  /** Answers whether there was a post to remove. */
  remove(postId: number): Promise<boolean>
}

/** Keeps posts in memory, starting from `seed`. Changes are lost on restart. */
export const createMemoryPostStore = (
  seed: readonly Post[] = []
): PostStore => {
  const posts = new Map(seed.map((post) => [post.id, post]))
  // Counts up and never down, so a removed post's id is not used again.
  let lastId = seed.reduce((highest, post) => Math.max(highest, post.id), 0)

  return {
    list: async (query) => paginate([...posts.values()], query),

    listByUser: async (userId, query) =>
      paginate(
        [...posts.values()].filter((post) => post.userId === userId),
        query
      ),

    get: async (postId) => posts.get(postId),

    exists: async (postId) => posts.has(postId),

    create: async (userId, input) => {
      lastId += 1
      const post = { id: lastId, userId, ...input }
      posts.set(post.id, post)

      return post
    },

    update: async (postId, changes) => {
      const post = posts.get(postId)
      if (!post) return undefined
      const updated = { ...post, ...changes }
      posts.set(postId, updated)

      return updated
    },

    remove: async (postId) => posts.delete(postId),
  }
}
