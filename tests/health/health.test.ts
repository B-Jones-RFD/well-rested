import { expect, it } from 'vitest'

import { createApp } from '../../src/app.ts'
import { emptyDeps } from '../support/stand-ins.ts'

const appThatIs = (ready: boolean) =>
  createApp({ ...emptyDeps(), health: { ready: async () => ready } })

it('is live even when it is not ready', async () => {
  const res = await appThatIs(false).request('/health/live')

  expect(res.status).toBe(200)
  expect(res.headers.get('Cache-Control')).toBe('no-store')
})

it('is ready when what it depends on responds', async () => {
  const res = await appThatIs(true).request('/health/ready')

  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({ status: 'ok' })
})

it('answers 503 when something it depends on is down', async () => {
  const res = await appThatIs(false).request('/health/ready')

  expect(res.status).toBe(503)
  expect(await res.json()).toMatchObject({
    type: 'about:blank',
    title: 'Service Unavailable',
  })
})
