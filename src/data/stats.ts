import { lastKnown, verifiedOn, type Source, type Stats } from './profile.ts'
type Fields = Record<string, unknown>
export type Snapshot = {
  asOf?: string
  data?: Partial<{ [K in Source]: Partial<Stats[K]> }>
  dates?: Record<string, string>
}
function valid(key: string, value: unknown, sample: unknown): boolean {
  if (typeof sample === 'number')
    return typeof value === 'number' && Number.isFinite(value) && value >= 0
  if (typeof sample === 'string') return typeof value === 'string' && !!value.trim()
  if (Array.isArray(sample))
    return Array.isArray(value) && value.length > 0 && value.every((v) => valid(key, v, sample[0]))
  const repo = value as { name?: string; date?: string }
  return (
    key === 'latest' &&
    typeof repo?.name === 'string' &&
    !!repo.name &&
    typeof repo.date === 'string' &&
    Number.isFinite(Date.parse(repo.date))
  )
}
// Whitelist and validate each field independently. A zero streak is valid.
export function fields<K extends Source>(id: K, input: unknown): Partial<Stats[K]> {
  const raw = (input ?? {}) as Fields
  return Object.fromEntries(
    Object.entries(lastKnown[id])
      .filter(([k, v]) => valid(k, raw[k], v))
      .map(([k]) => [k, raw[k]]),
  ) as Partial<Stats[K]>
}
export function resolveStats<K extends Source>(id: K, input: unknown, snapshot: Snapshot) {
  const live = fields(id, input),
    saved = fields(id, snapshot.data?.[id])
  const dates = Object.keys(lastKnown[id])
    .filter((k) => !(k in live))
    .map((k) =>
      k in saved ? snapshot.dates?.[id + '.' + k] || snapshot.asOf || verifiedOn : verifiedOn,
    )
  return { values: { ...lastKnown[id], ...saved, ...live } as Stats[K], date: dates.sort()[0] }
}
