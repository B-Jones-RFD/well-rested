import { createRoute, OpenAPIHono } from '@hono/zod-openapi'

import type { AppEnv } from '../http/env.ts'
import { invalidRequestResponse } from '../http/invalid-request.ts'
import { PageQuery } from '../http/paging.ts'
import {
  bodyProblemResponses,
  problem,
  problemResponse,
} from '../http/problem.ts'
import { UserParams } from '../users/users.schemas.ts'
import {
  NewPost,
  Post,
  PostChanges,
  PostPage,
  PostParams,
} from './posts.schemas.ts'
import type { PostStore } from './posts.store.ts'

/** What the post routes need. Of users and comments, only the one function each. */
export type PostDeps = {
  posts: PostStore
  users: { exists(userId: number): Promise<boolean> }
  comments: { removeByPost(postId: number): Promise<void> }
}

const tags = ['Posts']
const noPost = problemResponse('No such post')
const noUser = problemResponse('No such user')

const listPosts = createRoute({
  method: 'get',
  path: '/posts',
  tags,
  request: { query: PageQuery },
  responses: {
    200: {
      description: 'A page of posts',
      content: { 'application/json': { schema: PostPage } },
    },
    400: invalidRequestResponse,
  },
})

const listUserPosts = createRoute({
  method: 'get',
  path: '/users/{userId}/posts',
  tags,
  request: { params: UserParams, query: PageQuery },
  responses: {
    200: {
      description: "A page of the user's posts",
      content: { 'application/json': { schema: PostPage } },
    },
    400: invalidRequestResponse,
    404: noUser,
  },
})

const createPost = createRoute({
  method: 'post',
  path: '/users/{userId}/posts',
  tags,
  request: {
    params: UserParams,
    body: {
      required: true,
      content: { 'application/json': { schema: NewPost } },
    },
  },
  responses: {
    201: {
      description: 'The new post. `Location` holds its address',
      content: { 'application/json': { schema: Post } },
    },
    400: invalidRequestResponse,
    404: noUser,
    ...bodyProblemResponses,
  },
})

const getPost = createRoute({
  method: 'get',
  path: '/posts/{postId}',
  tags,
  request: { params: PostParams },
  responses: {
    200: {
      description: 'The post',
      content: { 'application/json': { schema: Post } },
    },
    400: invalidRequestResponse,
    404: noPost,
  },
})

const updatePost = createRoute({
  method: 'patch',
  path: '/posts/{postId}',
  tags,
  request: {
    params: PostParams,
    body: {
      required: true,
      content: { 'application/json': { schema: PostChanges } },
    },
  },
  responses: {
    200: {
      description: 'The changed post',
      content: { 'application/json': { schema: Post } },
    },
    400: invalidRequestResponse,
    404: noPost,
    ...bodyProblemResponses,
  },
})

const deletePost = createRoute({
  method: 'delete',
  path: '/posts/{postId}',
  tags,
  request: { params: PostParams },
  responses: {
    204: { description: 'The post and its comments are gone' },
    400: invalidRequestResponse,
    404: noPost,
  },
})

export const postRoutes = ({ posts, users, comments }: PostDeps) =>
  new OpenAPIHono<AppEnv>()
    .openapi(listPosts, async (c) => {
      const page = await posts.list(c.req.valid('query'))

      return c.json(page, 200)
    })

    .openapi(listUserPosts, async (c) => {
      const { userId } = c.req.valid('param')
      if (!(await users.exists(userId))) {
        return problem(c, 404, 'No user has that id')
      }
      const page = await posts.listByUser(userId, c.req.valid('query'))

      return c.json(page, 200)
    })

    .openapi(createPost, async (c) => {
      const { userId } = c.req.valid('param')
      if (!(await users.exists(userId))) {
        return problem(c, 404, 'No user has that id')
      }
      const post = await posts.create(userId, c.req.valid('json'))

      return c.json(post, 201, { Location: `/v1/posts/${post.id}` })
    })

    .openapi(getPost, async (c) => {
      const { postId } = c.req.valid('param')
      const post = await posts.get(postId)
      if (!post) return problem(c, 404, 'No post has that id')

      return c.json(post, 200)
    })

    .openapi(updatePost, async (c) => {
      const { postId } = c.req.valid('param')
      const post = await posts.update(postId, c.req.valid('json'))
      if (!post) return problem(c, 404, 'No post has that id')

      return c.json(post, 200)
    })

    .openapi(deletePost, async (c) => {
      const { postId } = c.req.valid('param')
      if (!(await posts.remove(postId))) {
        return problem(c, 404, 'No post has that id')
      }
      await comments.removeByPost(postId)

      return c.body(null, 204)
    })
