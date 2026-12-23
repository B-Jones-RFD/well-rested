import type { ChildProcess } from 'node:child_process'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createInterface } from 'node:readline'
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

afterEach(() => {
  child?.kill('SIGKILL')
  source?.stop()
})

it('loads its data, serves it, and stops when told to', async () => {
  source = await startSource({
    '/users': [aSourceUser(1)],
    '/posts': [post],
    '/comments': [aComment(1, 1)],
    '/albums': [anAlbum(1, 1)],
    '/photos': [aPhoto(1, 1)],
    '/todos': [aTodo(1, 1, true)],
  })
  const { line, started } = await runUntil('Listening', {
    SOURCE_URL: source.url,
  })

  const res = await fetch(`http://127.0.0.1:${line.port}/v1/posts/1`)
  expect(await res.json()).toEqual(post)

  const exited = once(started, 'exit')
  started.kill('SIGTERM')
  const [code] = (await exited) as [number]
  expect(code).toBe(0)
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
