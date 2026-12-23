import { afterEach, expect, it } from 'vitest'

import { createJsonPlaceholderClient } from '../../src/jsonplaceholder/jsonplaceholder.client.ts'
import { aSourceUser, aUser } from '../support/samples.ts'
import { startSource } from '../support/source-server.ts'

const post = { id: 1, userId: 1, title: 'First', body: 'Text' }
let source: Awaited<ReturnType<typeof startSource>> | undefined

const clientFor = async (bodies: Record<string, unknown>) => {
  source = await startSource(bodies)

  return createJsonPlaceholderClient({ baseUrl: `${source.url}/` })
}

afterEach(() => source?.stop())

it('keeps only the fields it knows', async () => {
  const client = await clientFor({ '/posts': [{ ...post, extra: true }] })

  expect(await client.posts()).toEqual([post])
})

it("turns a user into this service's own shape", async () => {
  const client = await clientFor({ '/users': [aSourceUser(1)] })

  expect(await client.users()).toEqual([aUser(1)])
})

it('refuses a record that is not as expected, saying where', async () => {
  const client = await clientFor({ '/posts': [post, { ...post, title: 5 }] })

  await expect(client.posts()).rejects.toThrow('first at "1.title"')
})

it('refuses an answer that is not a success', async () => {
  const client = await clientFor({})

  await expect(client.posts()).rejects.toThrow(
    'JSONPlaceholder /posts could not be read (status 503)'
  )
})
