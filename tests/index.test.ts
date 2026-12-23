import type { ChildProcess } from 'node:child_process'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import type { IncomingMessage } from 'node:http'
import { createServer, get } from 'node:http'
import type { AddressInfo } from 'node:net'
import { createInterface } from 'node:readline'
import { json } from 'node:stream/consumers'
import { afterEach, expect, it } from 'vitest'

import {
  aComment,
  anAlbum,
  aPhoto,
  aSourceUser,
  aTodo,
} from './support/samples.ts'
import { startSource } from './support/source-server.ts'

type Line = { message: string; port?: number; error?: string }

const post = { id: 1, userId: 1, title: 'First', body: 'Text' }
let child: ChildProcess | undefined
let source: Awaited<ReturnType<typeof startSource>> | undefined

/** Runs the service and answers the first log line with this message. */
const runUntil = async (message: string, env: Record<string, string>) => {
  const started = spawn(process.execPath, ['src/index.ts'], {
    env: { PATH: process.env.PATH, PORT: '0', ...env },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  child = started
  for await (const text of createInterface({ input: started.stdout })) {
    const line = JSON.parse(text) as Line
    if (line.message === message) return { line, started }
  }
  throw new Error(`The service ended without logging "${message}"`)
}

/** Runs the service with one record of each kind, until it logs this message. */
const runWithData = async (
  message = 'Listening',
  env: Record<string, string> = {}
) => {
  source = await startSource({
    '/users': [aSourceUser(1)],
    '/posts': [post],
    '/comments': [aComment(1, 1)],
    '/albums': [anAlbum(1, 1)],
    '/photos': [aPhoto(1, 1)],
    '/todos': [aTodo(1, 1, true)],
  })

  return runUntil(message, { SOURCE_URL: source.url, ...env })
}

afterEach(() => {
  child?.kill('SIGKILL')
  source?.stop()
})

it('loads its data, serves it, and stops when told to', async () => {
  const { line, started } = await runWithData()

  const res = await fetch(`http://127.0.0.1:${line.port}/v1/posts/1`)
  expect(await res.json()).toEqual(post)

  const exited = once(started, 'exit')
  started.kill('SIGTERM')
  const [code] = (await exited) as [number]
  expect(code).toBe(0)
})

it('answers an address the Node adapter refuses with a problem', async () => {
  const { line } = await runWithData()

  // fetch() would tidy the address before sending it.
  const request = get({
    host: '127.0.0.1',
    port: line.port,
    path: '/v1/%2e%2e',
    agent: false,
  })
  const [res] = (await once(request, 'response')) as [IncomingMessage]

  expect(res.statusCode).toBe(400)
  expect(res.headers['content-type']).toBe('application/problem+json')
  expect(res.headers['x-request-id']).toBeTruthy()
  expect(await json(res)).toMatchObject({ type: 'about:blank', status: 400 })
})

it('logs a failed start when its port is taken', async () => {
  const other = createServer()
  other.listen(0)
  await once(other, 'listening')
  const { port } = other.address() as AddressInfo

  try {
    const { line, started } = await runWithData('Could not start', {
      PORT: String(port),
    })
    if (started.exitCode === null) await once(started, 'exit')

    expect(line.error).toContain('EADDRINUSE')
    expect(started.exitCode).toBe(1)
  } finally {
    other.close()
  }
})

it('does not start when its data cannot be loaded', async () => {
  source = await startSource({})
  const { line, started } = await runUntil('Could not start', {
    SOURCE_URL: source.url,
  })
  if (started.exitCode === null) await once(started, 'exit')

  expect(line.error).toContain('could not be read')
  expect(started.exitCode).toBe(1)
})
