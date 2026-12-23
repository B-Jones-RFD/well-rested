import { once } from 'node:events'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'

/** Stands in for JSONPlaceholder: answers each path with its body, or 503. */
export const startSource = async (bodies: Record<string, unknown>) => {
  const server = createServer((req, res) => {
    const body = bodies[req.url ?? '']
    res.statusCode = body === undefined ? 503 : 200
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify(body ?? {}))
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const { port } = server.address() as AddressInfo

  return {
    url: `http://127.0.0.1:${port}`,
    stop: () => {
      server.closeAllConnections()
      server.close()
    },
  }
}
