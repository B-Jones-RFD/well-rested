import { expect, it } from 'vitest'

import { createApp } from '../src/app.ts'
import { emptyDeps } from './support/stand-ins.ts'

const app = createApp(emptyDeps())

it('publishes the agreed contract', async () => {
  const res = await app.request('/openapi.json')
  const document: unknown = await res.json()

  expect(res.status).toBe(200)
  await expect(`${JSON.stringify(document, null, 2)}\n`).toMatchFileSnapshot(
    '../openapi.json'
  )
})

it('serves the page in public/ at the root', async () => {
  const res = await app.request('/')

  expect(res.status).toBe(200)
  expect(res.headers.get('Content-Type')).toContain('text/html')
})

it('answers a range outside a static file with a 416 problem', async () => {
  const res = await app.request('/styles.css', {
    headers: { Range: 'bytes=999999-' },
  })

  expect(res.status).toBe(416)
  expect(res.headers.get('Content-Type')).toBe('application/problem+json')
  expect(res.headers.get('Content-Range')).toMatch(/^bytes \*\/\d+$/)
  expect(await res.json()).toMatchObject({
    type: 'about:blank',
    title: 'Range Not Satisfiable',
    status: 416,
  })
})

it.each(['GET', 'POST'])(
  'answers %s for an unknown address with a 404 problem',
  async (method) => {
    const res = await app.request('/nothing-here', { method })

    expect(res.status).toBe(404)
    expect(res.headers.get('Content-Type')).toBe('application/problem+json')
  }
)
