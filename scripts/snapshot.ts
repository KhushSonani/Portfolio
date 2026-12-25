import { readFile, writeFile } from 'node:fs/promises'
import { sources, lastKnown, verifiedOn } from '../src/data/profile.ts'
import { type Snapshot, resolveStats } from '../src/data/stats.ts'
import { fetchStats } from '../server/stats.ts'

const file = 'public/stats.json'
const prior: Snapshot = JSON.parse(await readFile(file, 'utf8'))
const today = new Date().toISOString().slice(0, 10)
const dates: Record<string, string> = {}
let successes = 0
const entries = await Promise.all(
  sources.map(async (id) => {
    const update = await fetchStats(id).catch(() => ({}))
    if (Object.keys(update).length) successes++
    const { values } = resolveStats(id, update, prior)
    for (const field of Object.keys(lastKnown[id])) {
      const key = id + '.' + field
      if (!(field in update)) dates[key] = prior.dates?.[key] || prior.asOf || verifiedOn
    }
    return [id, values]
  }),
)
if (!successes) throw new Error('All sources unavailable; keeping previous snapshot')
await writeFile(
  file,
  JSON.stringify({ asOf: today, dates, data: Object.fromEntries(entries) }, null, 2) + '\n',
)
