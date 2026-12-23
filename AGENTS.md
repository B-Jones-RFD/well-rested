# Working in this repository

A small Hono API that shows one way to structure a service. The README explains the design; keep to it.

- One folder per resource in `src/`: schemas, store and routes. Tests mirror it in `tests/`. Static files are in `public/`.
- Routes are declared with `createRoute()` and read input through `c.req.valid()`. A JSON body sets `required: true`.
- A resource gets what it needs as arguments. It never imports another resource's routes or store.
- Every error is a problem (RFC 9457) and is declared in the route's `responses`, except 405 and 500, which belong to no single route.
- Relative imports carry `.ts`, and only syntax Node can strip is used. There is no build.
- `openapi.json` is the contract. A change to it is a change callers will see.

Before a change is done, these pass: `npm run format`, `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`.
