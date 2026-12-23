import { RequestError } from '@hono/node-server'
import { afterEach, expect, it, vi } from 'vitest'

import { answerListenerError } from '../../src/http/listener-errors.ts'

afterEach(() => {
  vi.restoreAllMocks()
})

it('answers a refused request with a 400 problem', async () => {
  const res = await answerListenerError(new RequestError('Invalid URL'))

  expect(res.status).toBe(400)
  expect(res.headers.get('Content-Type')).toBe('application/problem+json')
  expect(res.headers.get('X-Request-Id')).toBeTruthy()
  expect(await res.json()).toEqual({
    type: 'about:blank',
    title: 'Bad Request',
    status: 400,
    detail: 'The address or the Host header is not valid',
  })
})

it.each([new Error('secret-host refused'), 'secret-host refused'])(
  'answers any other failure with a 500 problem that hides its cause',
  async (cause) => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})

    const res = await answerListenerError(cause)

    expect(res.status).toBe(500)
    expect(await res.text()).not.toContain('secret-host')
    expect(log).toHaveBeenCalledOnce()
    expect(JSON.stringify(log.mock.calls)).not.toContain('secret-host')
  }
)
