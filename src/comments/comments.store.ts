import type { Page, PageQuery } from '../http/paging.ts'
import { paginate } from '../http/paging.ts'
import type { Comment, CommentChanges, NewComment } from './comments.schemas.ts'

export type CommentStore = {
  listByPost(postId: number, query: PageQuery): Promise<Page<Comment>>
  get(commentId: number): Promise<Comment | undefined>
  create(postId: number, input: NewComment): Promise<Comment>
  /** Answers undefined when there is no such comment. */
  update(
    commentId: number,
    changes: CommentChanges
  ): Promise<Comment | undefined>
  /** Answers whether there was a comment to remove. */
  remove(commentId: number): Promise<boolean>
  removeByPost(postId: number): Promise<void>
}

/** Keeps comments in memory, starting from `seed`. Changes are lost on restart. */
export const createMemoryCommentStore = (
  seed: readonly Comment[] = []
): CommentStore => {
  const comments = new Map(seed.map((comment) => [comment.id, comment]))
  // Counts up and never down, so a removed comment's id is not used again.
  let lastId = seed.reduce((highest, { id }) => Math.max(highest, id), 0)

  const ofPost = (postId: number) =>
    [...comments.values()].filter((comment) => comment.postId === postId)

  return {
    listByPost: async (postId, query) => paginate(ofPost(postId), query),

    get: async (commentId) => comments.get(commentId),

    create: async (postId, input) => {
      lastId += 1
      const comment = { id: lastId, postId, ...input }
      comments.set(comment.id, comment)

      return comment
    },

    update: async (commentId, changes) => {
      const comment = comments.get(commentId)
      if (!comment) return undefined
      const updated = { ...comment, ...changes }
      comments.set(commentId, updated)

      return updated
    },

    remove: async (commentId) => comments.delete(commentId),

    removeByPost: async (postId) => {
      for (const { id } of ofPost(postId)) comments.delete(id)
    },
  }
}
