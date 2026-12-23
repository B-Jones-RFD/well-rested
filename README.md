# well-rested

A small REST API built with [Hono](https://hono.dev), [Zod](https://zod.dev) and TypeScript, to show one way to structure a service: a folder per resource, plain function arguments instead of a DI container, and an OpenAPI document generated from the same schemas that validate requests.

Its data comes from [JSONPlaceholder](https://jsonplaceholder.typicode.com). It is loaded once at start and held in memory, so changes are lost on restart.

> **Experimental example only.** This repository exists for experimentation and reference. It is not maintained as a product, and **contributions and issues are not accepted**. It has no authentication, so don't deploy it as it is.

## Running it

Requires **Node.js 24.12 or later**, which runs TypeScript directly. There is no build step.

```sh
npm install
npm run dev       # http://localhost:3000
```

| Setting      | Default                                | Purpose                       |
| ------------ | -------------------------------------- | ----------------------------- |
| `PORT`       | `3000`                                 | The port to listen on         |
| `SOURCE_URL` | `https://jsonplaceholder.typicode.com` | Where the data is loaded from |

Settings can go in a `.env` file; `.env.example` lists them.

| Command             | Does                                       |
| ------------------- | ------------------------------------------ |
| `npm test`          | Runs the tests, without network access     |
| `npm run typecheck` | Checks types, which Node does not          |
| `npm run lint`      | ESLint, including the import rules below   |
| `npm run format`    | Prettier                                   |

## The API

| Path                          | Methods            |
| ----------------------------- | ------------------ |
| `/v1/users`                   | GET                |
| `/v1/users/{userId}`          | GET                |
| `/v1/users/{userId}/posts`    | GET, POST          |
| `/v1/users/{userId}/albums`   | GET                |
| `/v1/users/{userId}/todos`    | GET                |
| `/v1/posts`                   | GET                |
| `/v1/posts/{postId}`          | GET, PATCH, DELETE |
| `/v1/posts/{postId}/comments` | GET, POST          |
| `/v1/comments/{commentId}`    | GET, PATCH, DELETE |
| `/v1/albums`                  | GET                |
| `/v1/albums/{albumId}`        | GET                |
| `/v1/albums/{albumId}/photos` | GET                |
| `/v1/photos/{photoId}`        | GET                |
| `/v1/todos`                   | GET                |
| `/v1/todos/{todoId}`          | GET                |

`/health/live` and `/health/ready` are for probes, and `/openapi.json` is the full contract.

- **An item has one address.** A comment is `/v1/comments/7`, not also `/v1/posts/2/comments/7`.
- **Collections nest one level under their parent.** The parent comes from the path, so a new comment's body does not repeat the post's id. A parent that doesn't exist is a 404, not an empty list.
- **Lists are paged** with `page` and `pageSize` (20 by default, 100 at most), and answer `{ items, page, pageSize, total }`. Todos also filter by `completed`.

## Layout

```
src/
  index.ts            the only module with side effects: config → data → app → serve
  app.ts              createApp(deps): middleware, errors, routes, static files
  config.ts, log.ts   settings from the environment; one JSON line per log entry
  http/               what resources share: problems, paging, ids, text
  jsonplaceholder/    the client for the source data
  posts/              one folder per resource (also users, comments, albums, photos, todos)
    posts.schemas.ts  Zod schemas, and the types inferred from them
    posts.store.ts    the PostStore type and its in-memory version
    posts.routes.ts   route definitions and their handlers
tests/                mirrors src/
public/               static files, served at /
openapi.json          the generated contract, committed so changes show in a diff
```

## How it is built

### The route definition is the contract

One `createRoute()` gives the validation, the handler's types and the OpenAPI document, so they can't disagree. The handler takes valid input, calls a store and returns a response:

```ts
.openapi(getPost, async (c) => {
  const { postId } = c.req.valid('param')
  const post = await posts.get(postId)
  if (!post) return problem(c, 404, 'No post has that id')

  return c.json(post, 200)
})
```

A test compares the generated document with `openapi.json`. After an intended change, `npm test -- --update` accepts the new one.

### Dependencies are arguments

`createApp` receives everything the service needs and passes it on. Each resource says what it wants, and asks other resources for a single function rather than their store:

```ts
export type CommentDeps = {
  comments: CommentStore
  posts: { exists(postId: number): Promise<boolean> }
}
```

`index.ts` passes the real stores and tests pass their own, so no test mocks a module. ESLint stops a resource from importing another's routes or store.

### Errors are problems

Every error body follows [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457). When the status says it all, `type` is `about:blank`. An invalid request has a type of its own, because callers can act on what it adds:

```json
{
  "type": "/problems/invalid-request",
  "title": "Invalid request",
  "status": 400,
  "detail": "The query string is not valid",
  "errors": [{ "detail": "…", "parameter": "pageSize" }]
}
```

The type is also an address: `/problems/invalid-request` is a page that explains it. Faults in a body carry a JSON Pointer, such as `"pointer": "#/title"`. Expected errors are returned by handlers and declared in the contract, as are the 413 and 415 that a body can cause. Unexpected ones are thrown, logged without their message, and answered with a plain 500. That 500, and the 405 for a method an address does not support, are left out of the contract because they belong to no single route.

### The source is not the contract

The JSONPlaceholder client checks every record with Zod and maps it to this API's own shape. For users, `zipcode` becomes `postalCode`, `catchPhrase` becomes `slogan`, and the coordinates become numbers.

The port opens only once all the data has loaded, so no request sees part of it. If loading fails, the process logs which collection was at fault and exits.

### Tests go through the front door

Most tests are requests made with Hono's `app.request()` against the real app, with no network. `tests/index.test.ts` goes further: it starts the actual process against a stand-in for JSONPlaceholder, makes a request, and checks that `SIGTERM` stops it cleanly.

## Licence

MIT. Sample data is from [JSONPlaceholder](https://github.com/typicode/jsonplaceholder), fetched at run time and not included here.
