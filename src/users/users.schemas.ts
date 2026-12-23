import { z } from '@hono/zod-openapi'

import { id, pathId } from '../http/ids.ts'
import { pageOf } from '../http/paging.ts'

const Address = z
  .object({
    street: z.string(),
    suite: z.string(),
    city: z.string(),
    postalCode: z.string(),
    latitude: z.number(),
    longitude: z.number(),
  })
  .openapi('Address')

const Company = z
  .object({ name: z.string(), slogan: z.string() })
  .openapi('Company')

export const User = z
  .object({
    id,
    name: z.string(),
    username: z.string(),
    email: z.string(),
    phone: z.string(),
    website: z.string(),
    address: Address,
    company: Company,
  })
  .openapi('User')
export type User = z.infer<typeof User>

export const UserPage = pageOf(User).openapi('UserPage')

export const UserParams = z.object({ userId: pathId })
