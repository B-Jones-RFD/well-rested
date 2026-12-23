import { expect, it } from 'vitest'

import { readConfig } from '../src/config.ts'

it('has a default for every setting', () => {
  expect(readConfig({})).toEqual({
    port: 3000,
    sourceUrl: 'https://jsonplaceholder.typicode.com',
  })
})

it('reads the settings it is given', () => {
  const env = { PORT: '8080', SOURCE_URL: 'http://localhost:4000' }

  expect(readConfig(env)).toEqual({
    port: 8080,
    sourceUrl: 'http://localhost:4000',
  })
})

it.each([
  ['PORT', ''],
  ['PORT', 'http'],
  ['PORT', '70000'],
  ['SOURCE_URL', 'ftp://secret-host'],
])('names %s, and not its value, when it is "%s"', (name, value) => {
  expect(() => readConfig({ [name]: value })).toThrow(
    new Error(`Invalid settings: ${name}`)
  )
})
