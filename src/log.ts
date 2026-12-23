type Level = 'info' | 'error'

/** Writes one line of JSON to standard output. Never pass bodies, secrets or personal data. */
export const log = (
  level: Level,
  message: string,
  fields: Record<string, unknown> = {}
) => {
  const time = new Date().toISOString()
  console.log(JSON.stringify({ time, level, message, ...fields }))
}
