import { createRoute, OpenAPIHono } from '@hono/zod-openapi'

import type { AppEnv } from '../http/env.ts'
import { invalidRequestResponse } from '../http/invalid-request.ts'
import { PageQuery } from '../http/paging.ts'
import {
  bodyProblemResponses,
  problem,
  problemResponse,
} from '../http/problem.ts'
import { PostParams } from '../posts/posts.schemas.ts'
import {
  Comment,
  CommentChanges,
  CommentPage,
  CommentParams,
  NewComment,
} from './comments.schemas.ts'
import type { CommentStore } from './comments.store.ts'

/** What the comment routes need. Of posts, only whether one exists. */
export type CommentDeps = {
  comments: CommentStore
  posts: { exists(postId: number): Promise<boolean> }
}

const tags = ['Comments']
const noComment = problemResponse('No such comment')
const noPost = problemResponse('No such post')

const listPostComments = createRoute({
  method: 'get',
  path: '/posts/{postId}/comments',
  tags,
  request: { params: PostParams, query: PageQuery },
  responses: {
    200: {
      description: "A page of the post's comments",
      content: { 'application/json': { schema: CommentPage } },
    },
    400: invalidRequestResponse,
    404: noPost,
  },
})

const createComment = createRoute({
  method: 'post',
  path: '/posts/{postId}/comments',
  tags,
  request: {
    params: PostParams,
    body: {
      required: true,
      content: { 'application/json': { schema: NewComment } },
    },
  },
  responses: {
    201: {
      description: 'The new comment. `Location` holds its address',
      content: { 'application/json': { schema: Comment } },
    },
    400: invalidRequestResponse,
    404: noPost,
    ...bodyProblemResponses,
  },
})

const getComment = createRoute({
  method: 'get',
  path: '/comments/{commentId}',
  tags,
  request: { params: CommentParams },
  responses: {
    200: {
      description: 'The comment',
      content: { 'application/json': { schema: Comment } },
    },
    400: invalidRequestResponse,
    404: noComment,
  },
})

const updateComment = createRoute({
  method: 'patch',
  path: '/comments/{commentId}',
  tags,
  request: {
    params: CommentParams,
    body: {
      required: true,
      content: { 'application/json': { schema: CommentChanges } },
    },
  },
  responses: {
    200: {
      description: 'The changed comment',
      content: { 'application/json': { schema: Comment } },
    },
    400: invalidRequestResponse,
    404: noComment,
    ...bodyProblemResponses,
  },
})

const deleteComment = createRoute({
  method: 'delete',
  path: '/comments/{commentId}',
  tags,
  request: { params: CommentParams },
  responses: {
    204: { description: 'The comment is gone' },
    400: invalidRequestResponse,
    404: noComment,
  },
})

export const commentRoutes = ({ comments, posts }: CommentDeps) =>
  new OpenAPIHono<AppEnv>()
    .openapi(listPostComments, async (c) => {
      const { postId } = c.req.valid('param')
      if (!(await posts.exists(postId))) {
        return problem(c, 404, 'No post has that id')
      }
      const page = await comments.listByPost(postId, c.req.valid('query'))

      return c.json(page, 200)
    })

    .openapi(createComment, async (c) => {
      const { postId } = c.req.valid('param')
      if (!(await posts.exists(postId))) {
        return problem(c, 404, 'No post has that id')
      }
      const comment = await comments.create(postId, c.req.valid('json'))

      return c.json(comment, 201, { Location: `/v1/comments/${comment.id}` })
    })

    .openapi(getComment, async (c) => {
      const { commentId } = c.req.valid('param')
      const comment = await comments.get(commentId)
      if (!comment) return problem(c, 404, 'No comment has that id')

      return c.json(comment, 200)
    })

    .openapi(updateComment, async (c) => {
      const { commentId } = c.req.valid('param')
      const comment = await comments.update(commentId, c.req.valid('json'))
      if (!comment) return problem(c, 404, 'No comment has that id')

      return c.json(comment, 200)
    })

    .openapi(deleteComment, async (c) => {
      const { commentId } = c.req.valid('param')
      if (!(await comments.remove(commentId))) {
        return problem(c, 404, 'No comment has that id')
      }

      return c.body(null, 204)
    })
