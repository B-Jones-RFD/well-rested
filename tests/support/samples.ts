import type { Album } from '../../src/albums/albums.schemas.ts'
import type { Comment } from '../../src/comments/comments.schemas.ts'
import type { Photo } from '../../src/photos/photos.schemas.ts'
import type { Todo } from '../../src/todos/todos.schemas.ts'
import type { User } from '../../src/users/users.schemas.ts'

export const aUser = (id: number): User => ({
  id,
  name: `User ${id}`,
  username: `user${id}`,
  email: `user${id}@example.com`,
  phone: '555-0100',
  website: 'example.com',
  address: {
    street: 'Main Street',
    suite: 'Suite 1',
    city: 'Springfield',
    postalCode: '12345',
    latitude: -37.3,
    longitude: 81.1,
  },
  company: { name: 'Example', slogan: 'For example' },
})

/** The user `aUser` gives, as JSONPlaceholder sends it. */
export const aSourceUser = (id: number) => {
  const { address, company, ...user } = aUser(id)

  return {
    ...user,
    address: {
      street: address.street,
      suite: address.suite,
      city: address.city,
      zipcode: address.postalCode,
      geo: { lat: '-37.3', lng: '81.1' },
    },
    company: { name: company.name, catchPhrase: company.slogan, bs: 'unused' },
  }
}

export const aComment = (id: number, postId: number): Comment => ({
  id,
  postId,
  name: `Comment ${id}`,
  email: 'reader@example.com',
  body: 'Text',
})

export const anAlbum = (id: number, userId: number): Album => ({
  id,
  userId,
  title: `Album ${id}`,
})

export const aPhoto = (id: number, albumId: number): Photo => ({
  id,
  albumId,
  title: `Photo ${id}`,
  url: `https://example.com/${id}/600`,
  thumbnailUrl: `https://example.com/${id}/150`,
})

export const aTodo = (
  id: number,
  userId: number,
  completed: boolean
): Todo => ({ id, userId, title: `Todo ${id}`, completed })
