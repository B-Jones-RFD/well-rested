import { createRoute, OpenAPIHono } from '@hono/zod-openapi'

import type { AppEnv } from '../http/env.ts'
import { invalidRequestResponse } from '../http/invalid-request.ts'
import { problem, problemResponse } from '../http/problem.ts'
import { UserParams } from '../users/users.schemas.ts'
import { Todo, TodoPage, TodoParams, TodoQuery } from './todos.schemas.ts'
import type { TodoStore } from './todos.store.ts'

/** What the todo routes need. Of users, only whether one exists. */
export type TodoDeps = {
  todos: TodoStore
  users: { exists(userId: number): Promise<boolean> }
}

const tags = ['Todos']

const listTodos = createRoute({
  method: 'get',
  path: '/todos',
  tags,
  request: { query: TodoQuery },
  responses: {
    200: {
      description: 'A page of todos',
      content: { 'application/json': { schema: TodoPage } },
    },
    400: invalidRequestResponse,
  },
})

const listUserTodos = createRoute({
  method: 'get',
  path: '/users/{userId}/todos',
  tags,
  request: { params: UserParams, query: TodoQuery },
  responses: {
    200: {
      description: "A page of the user's todos",
      content: { 'application/json': { schema: TodoPage } },
    },
    400: invalidRequestResponse,
    404: problemResponse('No such user'),
  },
})

const getTodo = createRoute({
  method: 'get',
  path: '/todos/{todoId}',
  tags,
  request: { params: TodoParams },
  responses: {
    200: {
      description: 'The todo',
      content: { 'application/json': { schema: Todo } },
    },
    400: invalidRequestResponse,
    404: problemResponse('No such todo'),
  },
})

export const todoRoutes = ({ todos, users }: TodoDeps) =>
  new OpenAPIHono<AppEnv>()
    .openapi(listTodos, async (c) => {
      const page = await todos.list(c.req.valid('query'))

      return c.json(page, 200)
    })

    .openapi(listUserTodos, async (c) => {
      const { userId } = c.req.valid('param')
      if (!(await users.exists(userId))) {
        return problem(c, 404, 'No user has that id')
      }
      const page = await todos.listByUser(userId, c.req.valid('query'))

      return c.json(page, 200)
    })

    .openapi(getTodo, async (c) => {
      const { todoId } = c.req.valid('param')
      const todo = await todos.get(todoId)
      if (!todo) return problem(c, 404, 'No todo has that id')

      return c.json(todo, 200)
    })
