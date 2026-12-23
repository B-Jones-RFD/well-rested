import { z } from 'zod'

import type { Album } from '../albums/albums.schemas.ts'
import type { Comment } from '../comments/comments.schemas.ts'
import type { Photo } from '../photos/photos.schemas.ts'
import type { Post } from '../posts/posts.schemas.ts'
import type { Todo } from '../todos/todos.schemas.ts'
import type { User } from '../users/users.schemas.ts'

const id = z.number().int().positive()
const degrees = z.string().regex(/^-?\d+(\.\d+)?$/)

const SourceUser = z.object({
  id,
  name: z.string(),
  username: z.string(),
  email: z.string(),
  phone: z.string(),
  website: z.string(),
  address: z.object({
    street: z.string(),
    suite: z.string(),
    city: z.string(),
    zipcode: z.string(),
    geo: z.object({ lat: degrees, lng: degrees }),
  }),
  company: z.object({ name: z.string(), catchPhrase: z.string() }),
})

const SourcePost = z.object({
  id,
  userId: id,
  title: z.string(),
  body: z.string(),
})

const SourceComment = z.object({
  id,
  postId: id,
  name: z.string(),
  email: z.string(),
  body: z.string(),
})

const SourceAlbum = z.object({ id, userId: id, title: z.string() })

const SourcePhoto = z.object({
  id,
  albumId: id,
  title: z.string(),
  url: z.string(),
  thumbnailUrl: z.string(),
})

const SourceTodo = z.object({
  id,
  userId: id,
  title: z.string(),
  completed: z.boolean(),
})

const toUser = ({
  address,
  company,
  ...user
}: z.infer<typeof SourceUser>): User => ({
  ...user,
  address: {
    street: address.street,
    suite: address.suite,
    city: address.city,
    postalCode: address.zipcode,
    latitude: Number(address.geo.lat),
    longitude: Number(address.geo.lng),
  },
  company: { name: company.name, slogan: company.catchPhrase },
})

export type JsonPlaceholderClient = {
  users(): Promise<User[]>
  posts(): Promise<Post[]>
  comments(): Promise<Comment[]>
  albums(): Promise<Album[]>
  photos(): Promise<Photo[]>
  todos(): Promise<Todo[]>
}

type Options = { baseUrl: string; timeoutMs?: number }

/** Reads whole collections from JSONPlaceholder, checking every record. */
export const createJsonPlaceholderClient = ({
  baseUrl,
  timeoutMs = 10_000,
}: Options): JsonPlaceholderClient => {
  const root = baseUrl.replace(/\/+$/, '')

  const fetchJson = async (path: string): Promise<unknown> => {
    const failed = `JSONPlaceholder ${path} could not be read`
    let res: Response
    let body: unknown
    try {
      res = await fetch(`${root}${path}`, {
        signal: AbortSignal.timeout(timeoutMs),
      })
      body = res.ok ? await res.json() : undefined
    } catch (cause) {
      // Only the kind of failure: a parse error's message quotes the body.
      const kind = cause instanceof Error ? cause.name : 'unknown'
      throw new Error(`${failed} (${kind})`, { cause })
    }
    if (!res.ok) throw new Error(`${failed} (status ${res.status})`)

    return body
  }

  const read = async <T>(path: string, item: z.ZodType<T>): Promise<T[]> => {
    const result = z.array(item).safeParse(await fetchJson(path))
    if (!result.success) {
      const first = result.error.issues[0]?.path.join('.')
      throw new Error(
        `JSONPlaceholder ${path} is not as expected, first at "${first}"`
      )
    }

    return result.data
  }

  return {
    users: async () => {
      const users = await read('/users', SourceUser)

      return users.map(toUser)
    },
    posts: () => read('/posts', SourcePost),
    comments: () => read('/comments', SourceComment),
    albums: () => read('/albums', SourceAlbum),
    photos: () => read('/photos', SourcePhoto),
    todos: () => read('/todos', SourceTodo),
  }
}
