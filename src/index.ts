import { serve } from '@hono/node-server'

import { createMemoryAlbumStore } from './albums/albums.store.ts'
import { createApp } from './app.ts'
import { createMemoryCommentStore } from './comments/comments.store.ts'
import { readConfig } from './config.ts'
import { createJsonPlaceholderClient } from './jsonplaceholder/jsonplaceholder.client.ts'
import { log } from './log.ts'
import { createMemoryPhotoStore } from './photos/photos.store.ts'
import { createMemoryPostStore } from './posts/posts.store.ts'
import { createMemoryTodoStore } from './todos/todos.store.ts'
import { createMemoryUserStore } from './users/users.store.ts'

const SHUTDOWN_LIMIT_MS = 10_000

const start = async () => {
  const config = readConfig()
  const source = createJsonPlaceholderClient({ baseUrl: config.sourceUrl })

  // Loaded before the port opens, so no request ever sees partial data.
  const [users, posts, comments, albums, photos, todos] = await Promise.all([
    source.users(),
    source.posts(),
    source.comments(),
    source.albums(),
    source.photos(),
    source.todos(),
  ])
  log('info', 'Data loaded', {
    users: users.length,
    posts: posts.length,
    comments: comments.length,
    albums: albums.length,
    photos: photos.length,
    todos: todos.length,
  })

  const app = createApp({
    // Everything is in memory, so a running service is a ready one.
    health: { ready: async () => true },
    users: createMemoryUserStore(users),
    posts: createMemoryPostStore(posts),
    comments: createMemoryCommentStore(comments),
    albums: createMemoryAlbumStore(albums),
    photos: createMemoryPhotoStore(photos),
    todos: createMemoryTodoStore(todos),
  })

  const server = serve({ fetch: app.fetch, port: config.port }, ({ port }) =>
    log('info', 'Listening', { port })
  )

  const stop = (signal: string) => {
    log('info', 'Stopping', { signal })
    // Finishes the requests under way, then exits. The timer covers one that hangs.
    server.close(() => process.exit(0))
    setTimeout(() => process.exit(1), SHUTDOWN_LIMIT_MS).unref()
  }
  process.once('SIGTERM', stop)
  process.once('SIGINT', stop)
}

try {
  await start()
} catch (error) {
  // Settings and the source client word their own messages, so they are safe to log.
  const message = error instanceof Error ? error.message : 'Unknown error'
  log('error', 'Could not start', { error: message })
  process.exit(1)
}
