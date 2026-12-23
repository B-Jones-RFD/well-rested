import { createMemoryAlbumStore } from '../../src/albums/albums.store.ts'
import type { Deps } from '../../src/app.ts'
import { createMemoryCommentStore } from '../../src/comments/comments.store.ts'
import { createMemoryPhotoStore } from '../../src/photos/photos.store.ts'
import { createMemoryPostStore } from '../../src/posts/posts.store.ts'
import { createMemoryTodoStore } from '../../src/todos/todos.store.ts'
import { createMemoryUserStore } from '../../src/users/users.store.ts'

/** Everything the app needs, holding nothing. A test overrides what it is about. */
export const emptyDeps = (): Deps => ({
  health: { ready: async () => true },
  users: createMemoryUserStore(),
  posts: createMemoryPostStore(),
  comments: createMemoryCommentStore(),
  albums: createMemoryAlbumStore(),
  photos: createMemoryPhotoStore(),
  todos: createMemoryTodoStore(),
})
