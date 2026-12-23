import type { Page } from '../http/paging.ts'
import { paginate } from '../http/paging.ts'
import type { Todo, TodoQuery } from './todos.schemas.ts'

export type TodoStore = {
  list(query: TodoQuery): Promise<Page<Todo>>
  listByUser(userId: number, query: TodoQuery): Promise<Page<Todo>>
  get(todoId: number): Promise<Todo | undefined>
}

/** Keeps todos in memory. */
export const createMemoryTodoStore = (
  seed: readonly Todo[] = []
): TodoStore => {
  const todos = new Map(seed.map((todo) => [todo.id, todo]))

  const find = (all: Todo[], { completed, ...page }: TodoQuery) =>
    paginate(
      completed === undefined
        ? all
        : all.filter((todo) => todo.completed === completed),
      page
    )

  return {
    list: async (query) => find([...todos.values()], query),

    listByUser: async (userId, query) =>
      find(
        [...todos.values()].filter((todo) => todo.userId === userId),
        query
      ),

    get: async (todoId) => todos.get(todoId),
  }
}
