import { z } from 'zod'

const Config = z.object({
  // 0 lets the system pick a free port, which the tests use.
  PORT: z
    .string()
    .regex(/^\d{1,5}$/)
    .transform(Number)
    .pipe(z.number().max(65_535))
    .default(3000),
  SOURCE_URL: z
    .url({ protocol: /^https?$/ })
    .default('https://jsonplaceholder.typicode.com'),
})

export type Config = { port: number; sourceUrl: string }

/**
 * Reads the settings from the environment.
 *
 * Throws when one is not valid, naming the variables and never their values.
 */
export const readConfig = (
  env: Record<string, string | undefined> = process.env
): Config => {
  const result = Config.safeParse(env)
  if (!result.success) {
    const names = new Set(result.error.issues.map(({ path }) => path.join('.')))
    throw new Error(`Invalid settings: ${[...names].join(', ')}`)
  }

  return { port: result.data.PORT, sourceUrl: result.data.SOURCE_URL }
}
