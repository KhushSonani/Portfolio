import test from 'node:test'
import assert from 'node:assert/strict'
import { fetchStats } from '../server/stats.ts'
import { resolveStats, fields } from '../src/data/stats.ts'
import { lastKnown, verifiedOn } from '../src/data/profile.ts'

test('missing and invalid fields fall back independently; real zeroes survive', () => {
  const { values, date } = resolveStats(
    'geeksforgeeks',
    { streak: 0, score: null, solved: 91, extra: true },
    { asOf: '2026-12-19', data: { geeksforgeeks: { score: 280, streak: 4 } } },
  )
  assert.deepEqual(values, {
    score: 280,
    solved: 91,
    streak: 0,
    instituteRank: lastKnown.geeksforgeeks.instituteRank,
  })
  assert.equal(date, verifiedOn)
  assert.deepEqual(fields('leetcode', { history: [], rating: NaN, html: 'invalid' }), {})
})
test('complete provider failure preserves snapshot and original date', () => {
  const saved = { ...lastKnown.codechef, rating: 1600 }
  const { values, date } = resolveStats('codechef', undefined, {
    asOf: '2026-12-22',
    data: { codechef: saved },
    dates: { 'codechef.rating': '2026-12-20' },
  })
  assert.deepEqual(values, saved)
  assert.equal(date, '2026-12-20')
  assert.deepEqual(resolveStats('codechef', null, {}).values, lastKnown.codechef)
  assert.equal(resolveStats('codechef', saved, {}).date, undefined)
})
test('GitHub extracts only contracted fields and counts consecutive days', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    assert.equal(url, 'https://api.github.com/graphql')
    assert.equal(new Headers(init.headers).get('Authorization'), 'Bearer fixture')
    const user = {
      followers: { totalCount: 14 },
      repositories: {
        totalCount: 1,
        nodes: [
          {
            name: 'Example',
            primaryLanguage: { name: 'TypeScript' },
            pushedAt: '2026-01-02T12:00:00Z',
          },
        ],
      },
      year: { contributionCalendar: { totalContributions: 12 } },
      contributionsCollection: {
        contributionCalendar: {
          weeks: [
            {
              contributionDays: [0, 2, 3, 0].map((contributionCount, i) => ({
                date: '2025-01-0' + (i + 1),
                contributionCount,
              })),
            },
          ],
        },
      },
    }
    return Response.json({ data: { user } })
  })
  assert.deepEqual(await fetchStats('github', 'fixture'), {
    publicRepos: 1,
    followers: 14,
    contributions: 12,
    streak: 2,
    heatmap: [0, 2, 3, 0],
    languages: ['TypeScript'],
    latest: { name: 'Example', date: '2026-01-02' },
  })
})
