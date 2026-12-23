import { serveStatic } from '@hono/node-server/serve-static'
import { OpenAPIHono } from '@hono/zod-openapi'
import { bodyLimit } from 'hono/body-limit'
import { methodNotAllowed } from 'hono/method-not-allowed'
import { requestId } from 'hono/request-id'
import { secureHeaders } from 'hono/secure-headers'

import type { AlbumDeps } from './albums/albums.routes.ts'
import { albumRoutes } from './albums/albums.routes.ts'
import type { CommentDeps } from './comments/comments.routes.ts'
import { commentRoutes } from './comments/comments.routes.ts'
import type { HealthDeps } from './health/health.routes.ts'
import { healthRoutes } from './health/health.routes.ts'
import type { AppEnv } from './http/env.ts'
import {
  explainBadRange,
  notFound,
  onError,
  rejectInvalid,
} from './http/errors.ts'
import { problem } from './http/problem.ts'
import type { PhotoDeps } from './photos/photos.routes.ts'
import { photoRoutes } from './photos/photos.routes.ts'
import type { PostDeps } from './posts/posts.routes.ts'
import { postRoutes } from './posts/posts.routes.ts'
import type { TodoDeps } from './todos/todos.routes.ts'
import { todoRoutes } from './todos/todos.routes.ts'
import type { UserDeps } from './users/users.routes.ts'
import { userRoutes } from './users/users.routes.ts'

// Each resource adds its own needs here.
export type Deps = HealthDeps &
  UserDeps &
  PostDeps &
  CommentDeps &
  AlbumDeps &
  PhotoDeps &
  TodoDeps

export const createApp = (deps: Deps) => {
  const app = new OpenAPIHono<AppEnv>({ defaultHook: rejectInvalid })

  app.use(requestId())
  app.use(secureHeaders())
  app.use(
    bodyLimit({
      maxSize: 1024 * 1024,
      onError: (c) => problem(c, 413, 'The body is over 1 MB'),
    })
  )
  app.use(
    methodNotAllowed({
      app,
      onMethodNotAllowed: (c, allowed) => {
        c.header('Allow', allowed.join(', '))

        return problem(c, 405, `This address supports ${allowed.join(', ')}`)
      },
    })
  )
  app.onError(onError)
  app.notFound(notFound)
  app.doc31('/openapi.json', {
    openapi: '3.1.0',
    info: { title: 'Well-rested', version: '1.0.0' },
  })

  const api = app
    .route('/', healthRoutes(deps))
    .route('/v1', userRoutes(deps))
    .route('/v1', postRoutes(deps))
    .route('/v1', commentRoutes(deps))
    .route('/v1', albumRoutes(deps))
    .route('/v1', photoRoutes(deps))
    .route('/v1', todoRoutes(deps))
  // Last, so routes are matched first. The path is from the repository root,
  // where the process starts.
  api.use('/*', explainBadRange)
  api.use('/*', serveStatic({ root: './public' }))

  return api
}

export type AppType = ReturnType<typeof createApp>
