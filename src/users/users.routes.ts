import { createRoute, OpenAPIHono } from '@hono/zod-openapi'

import type { AppEnv } from '../http/env.ts'
import { invalidRequestResponse } from '../http/invalid-request.ts'
import { PageQuery } from '../http/paging.ts'
import { problem, problemResponse } from '../http/problem.ts'
import { User, UserPage, UserParams } from './users.schemas.ts'
import type { UserStore } from './users.store.ts'

export type UserDeps = { users: UserStore }

const tags = ['Users']

const listUsers = createRoute({
  method: 'get',
  path: '/users',
  tags,
  request: { query: PageQuery },
  responses: {
    200: {
      description: 'A page of users',
      content: { 'application/json': { schema: UserPage } },
    },
    400: invalidRequestResponse,
  },
})

const getUser = createRoute({
  method: 'get',
  path: '/users/{userId}',
  tags,
  request: { params: UserParams },
  responses: {
    200: {
      description: 'The user',
      content: { 'application/json': { schema: User } },
    },
    400: invalidRequestResponse,
    404: problemResponse('No such user'),
  },
})

export const userRoutes = ({ users }: UserDeps) =>
  new OpenAPIHono<AppEnv>()
    .openapi(listUsers, async (c) => {
      const page = await users.list(c.req.valid('query'))

      return c.json(page, 200)
    })

    .openapi(getUser, async (c) => {
      const { userId } = c.req.valid('param')
      const user = await users.get(userId)
      if (!user) return problem(c, 404, 'No user has that id')

      return c.json(user, 200)
    })
